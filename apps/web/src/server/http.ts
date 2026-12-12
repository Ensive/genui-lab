import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, join } from "node:path";
import { EventType } from "@ag-ui/core";
import { EventSchema, RunAgentInputSchema } from "@ag-ui/core/schemas";
import { sharedStateFromAnalysis } from "@genui-lab/ag-ui-adapter";
import { pagePolicy } from "./page-policy";
import { analysis, type Provider, summarize } from "./provider";

const mime: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json",
  ".wasm": "application/wasm",
};

function json(res: ServerResponse, status: number, body: object) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function serveAsset(path: string, root: string, req: IncomingMessage, res: ServerResponse) {
  const name = path === "/" ? "index.html" : path.slice(1);
  const type = mime[extname(name)];
  if (
    !type ||
    !(name === "index.html" || name === "favicon.svg" || /^assets\/[a-zA-Z0-9._-]+$/.test(name))
  ) {
    return json(res, 404, { error: "Not found" });
  }
  const file = join(root, name);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return json(res, 404, { error: "Not found" });
  if (name === "index.html") res.setHeader("Content-Security-Policy", pagePolicy);
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": info.size,
    "Cache-Control": name.startsWith("assets/")
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(file)
    .on("error", () => res.destroy())
    .pipe(res);
}

export function parseInput(value: unknown) {
  const validated = RunAgentInputSchema.parse(value);
  // Only an empty, fresh AG-UI session may invoke the fixed Telemetry 001 task.
  const allowed = new Set([
    "threadId",
    "runId",
    "protocolVersion",
    "state",
    "messages",
    "tools",
    "context",
    "forwardedProps",
  ]);
  if (
    typeof value !== "object" ||
    !value ||
    Object.entries(value).some(([key, field]) => {
      if (!allowed.has(key)) return true;
      if (key === "threadId" || key === "runId") return !/^[a-zA-Z0-9:_-]{1,100}$/.test(field);
      if (key === "protocolVersion") return field !== "1.0";
      if (key === "state" || key === "forwardedProps")
        return (
          typeof field !== "object" ||
          !field ||
          Array.isArray(field) ||
          Object.keys(field).length > 0
        );
      return !Array.isArray(field) || field.length > 0;
    })
  )
    throw new Error("Unsupported input");
  return { threadId: validated.threadId, runId: validated.runId };
}

async function readInput(req: IncomingMessage) {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 8192) {
      req.resume();
      throw new Error("Request too large");
    }
    chunks.push(chunk);
  }
  return parseInput(JSON.parse(Buffer.concat(chunks).toString()));
}

async function streamAgent(
  res: ServerResponse,
  provider: Provider,
  ids: { threadId: string; runId: string },
) {
  const control = new AbortController();
  const timeout = setTimeout(() => control.abort(), 60000);
  res.once("close", () => control.abort());
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-store, no-transform",
    "X-Accel-Buffering": "no",
  });
  function send(event: object) {
    if (res.destroyed) throw new Error("Closed connection");
    const validated = EventSchema.parse({ ...event, timestamp: Date.now() });
    res.write(`data: ${JSON.stringify(validated)}\n\n`);
  }
  const messageId = `summary-${ids.runId}`;
  let ttftMs: number | null = null;
  let inputTokens: number | null = null;
  let outputTokens: number | null = null;
  let cost: number | null = null;
  const measurements = () => ({ ttftMs, inputTokens, outputTokens, cost });
  const usage = () => [
    {
      provider: provider.key ? "openrouter" : "local",
      model: provider.model,
      inputTokens: inputTokens ?? undefined,
      outputTokens: outputTokens ?? undefined,
    },
  ];
  try {
    send({ type: EventType.RUN_STARTED, ...ids, protocolVersion: "1.0" });
    send({ type: EventType.STATE_SNAPSHOT, snapshot: sharedStateFromAnalysis(analysis) });
    send({ type: EventType.TEXT_MESSAGE_START, messageId, role: "assistant" });
    const started = performance.now();
    for await (const frame of summarize(provider, control.signal)) {
      if (typeof frame !== "string") {
        inputTokens = frame.inputTokens ?? inputTokens;
        outputTokens = frame.outputTokens ?? outputTokens;
        cost = frame.cost ?? cost;
        continue;
      }
      const first = ttftMs === null;
      ttftMs ??= performance.now() - started;
      send({
        type: EventType.TEXT_MESSAGE_CONTENT,
        messageId,
        delta: frame,
        metadata: first ? { "genui-lab": measurements() } : undefined,
      });
    }
    send({ type: EventType.TEXT_MESSAGE_END, messageId });
    send({
      type: EventType.RUN_FINISHED,
      ...ids,
      outcome: { type: "success" },
      usage: usage(),
      result: measurements(),
    });
  } catch {
    if (!res.destroyed)
      send({
        type: EventType.RUN_ERROR,
        message: "Live summary unavailable or incomplete. Retry or switch to fixture.",
        usage: usage(),
        metadata: { "genui-lab": measurements() },
      });
  } finally {
    clearTimeout(timeout);
    control.abort();
    res.end();
  }
}

export function createLabServer(root: string, provider: Provider | null) {
  let active = 0;
  const starts: number[] = [];
  const server = createServer(
    { requestTimeout: 15000, headersTimeout: 10000 },
    async (req, res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "no-store");
      const path = req.url?.split("?")[0] ?? "";
      try {
        if (req.method === "GET" || req.method === "HEAD") {
          if (path === "/healthz") return json(res, 200, { status: "ok" });
          if (path === "/api/config")
            return json(res, 200, { liveAvailable: !!provider, model: provider?.model ?? null });
          return await serveAsset(path, root, req, res);
        }
        if (req.method !== "POST" || path !== "/api/agent")
          return json(res, 405, { error: "Method not allowed" });
        if (!provider) return json(res, 503, { error: "Live agent disabled" });
        if (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin")
          return json(res, 403, { error: "Same-origin requests only" });
        if (req.headers["content-type"]?.split(";")[0] !== "application/json")
          return json(res, 415, { error: "Expected JSON" });
        const ids = await readInput(req).catch(() => null);
        if (!ids) return json(res, 400, { error: "Expected an empty Telemetry 001 agent session" });
        const now = Date.now();
        while (starts[0] !== undefined && starts[0] <= now - 60000) starts.shift();
        if (active >= 2 || starts.length >= 8) {
          res.setHeader("Retry-After", "60");
          return json(res, 429, { error: "Live agent busy. Retry in a minute." });
        }
        starts.push(now);
        active++;
        try {
          await streamAgent(res, provider, ids);
        } finally {
          active--;
          console.info(JSON.stringify({ event: "agent_request", elapsedMs: Date.now() - now }));
        }
      } catch {
        if (res.headersSent) res.destroy();
        else json(res, 500, { error: "Request failed" });
      }
    },
  );
  return server;
}
