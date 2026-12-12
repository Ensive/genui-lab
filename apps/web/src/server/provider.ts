import { analyzeTelemetry } from "@genui-lab/domain";
import { CANONICAL_GENERATED_AT, TELEMETRY_DEMO_001 } from "@genui-lab/fixtures";
import { z } from "zod";

export type Provider = {
  endpoint: string;
  model: string;
  key?: string;
};

export function getProvider(env: NodeJS.ProcessEnv): Provider | null {
  if (env.LOCAL_MODEL_URL) {
    const url = new URL(env.LOCAL_MODEL_URL);
    if (
      url.protocol !== "http:" ||
      !["127.0.0.1", "[::1]"].includes(url.hostname) ||
      url.username ||
      url.password ||
      !env.LOCAL_MODEL_NAME
    ) {
      throw new Error("Local inference requires a loopback HTTP address and LOCAL_MODEL_NAME.");
    }
    return { endpoint: url.href, model: env.LOCAL_MODEL_NAME };
  }
  if (!env.OPENROUTER_API_KEY?.trim()) return null;
  return {
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    model: env.OPENROUTER_MODEL || "openai/gpt-4.1-mini",
    key: env.OPENROUTER_API_KEY.trim(),
  };
}

export const analysis = analyzeTelemetry(TELEMETRY_DEMO_001, {
  generatedAt: CANONICAL_GENERATED_AT,
});

function measurement(value: unknown, integer = true) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    (!integer || Number.isSafeInteger(value))
    ? value
    : null;
}

const choiceSchema = z.object({
  index: z.literal(0).optional(),
  delta: z.object({ role: z.literal("assistant").nullish(), content: z.string().nullish() }),
  finish_reason: z.string().min(1).nullish(),
});

export async function* readCompletion(body: ReadableStream<Uint8Array>) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const reader = body.getReader();
  let buffer = "";
  let bytes = 0;
  let contentLength = 0;
  let count = 0;
  let hasText = false;
  let finishReason: string | null = null;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) throw new Error("Truncated model stream");
      bytes += value.byteLength;
      if (bytes > 262144) throw new Error("Response too large");
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim() || line.startsWith(":") || /^(id|retry|event):/.test(line)) continue;
        if (!line.startsWith("data:")) throw new Error("Invalid stream field");
        const data = line.slice(5).trim();
        if (data === "[DONE]") {
          if (!hasText || finishReason !== "stop") throw new Error("Incomplete model response");
          return;
        }
        const frame = JSON.parse(data);
        // Usage may accompany the last choice or arrive separately, even on a failed run.
        if (frame?.usage != null) {
          if (typeof frame.usage !== "object" || Array.isArray(frame.usage))
            throw new Error("Invalid model usage");
          yield {
            inputTokens: measurement(frame.usage.prompt_tokens),
            outputTokens: measurement(frame.usage.completion_tokens),
            cost: measurement(frame.usage.cost, false),
          };
        }
        if (frame?.error != null || !Array.isArray(frame?.choices))
          throw new Error("Invalid model response");
        if (frame.choices.length === 0 && frame.usage) continue;
        if (finishReason !== null || frame.choices.length !== 1)
          throw new Error("Unexpected model choice");
        const choice = choiceSchema.parse(frame.choices[0]);
        finishReason = choice.finish_reason ?? null;
        const delta = choice.delta.content;
        if (delta) {
          contentLength += delta.length;
          if (contentLength > 4096 || ++count > 512) throw new Error("Output limit exceeded");
          if (delta.trim()) hasText = true;
          yield delta;
        }
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export async function* summarize(provider: Provider, signal: AbortSignal) {
  const response = await fetch(provider.endpoint, {
    method: "POST",
    signal,
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      ...(provider.key ? { Authorization: `Bearer ${provider.key}` } : {}),
    },
    body: JSON.stringify({
      model: provider.model,
      stream: true,
      stream_options: { include_usage: true },
      temperature: 0,
      max_tokens: 128,
      messages: [
        {
          role: "system",
          content:
            "Summarize synthetic telemetry in one short sentence. Report the supplied start and end times in UTC, peak temperature and severity. Do not speculate about causes, change data, prescribe action or issue commands.",
        },
        { role: "user", content: `${analysis.summary} Measured severity: ${analysis.status}.` },
      ],
    }),
  });
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get("content-type")?.includes("text/event-stream")
  ) {
    await response.body?.cancel();
    throw new Error("Inference unavailable");
  }
  yield* readCompletion(response.body);
}
