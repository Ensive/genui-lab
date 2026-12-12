import { TelemetryAnalysisSchema } from "@genui-lab/domain";
import { useEffect, useRef, useState } from "react";
import { type McpMountEvidence, resource, tool, toolResult } from "../../mcp/resource";

const protocolVersion = "2026-01-26";
const theme = () => (document.documentElement.classList.contains("dark") ? "dark" : "light");

export function McpExplorer({
  representation,
  onMount,
}: {
  representation: unknown;
  onMount: (mount: McpMountEvidence) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [phase, setPhase] = useState<"opening" | "ready" | "failed">("opening");

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const sandbox = element.sandbox.value;
    const parsed = TelemetryAnalysisSchema.safeParse(
      representation &&
        typeof representation === "object" &&
        "kind" in representation &&
        representation.kind === "mcp-app" &&
        "analysis" in representation
        ? representation.analysis
        : undefined,
    );
    if (!parsed.success) {
      setPhase("failed");
      return;
    }

    const telemetry = parsed.data;
    setPhase("opening");
    const url = URL.createObjectURL(new Blob([resource.text], { type: "text/html" }));
    let state: "opening" | "negotiating" | "ready" | "closed" = "opening";
    const timeout = window.setTimeout(() => {
      state = "closed";
      setPhase("failed");
    }, 8000);
    // An opaque-origin sandbox can only receive postMessage with "*" as its target origin.
    const messages: object[] = [];
    const send = (payload: object) => {
      const envelope = { jsonrpc: "2.0", ...payload };
      element.contentWindow?.postMessage(envelope, "*");
      if (state !== "ready") messages.push(envelope);
    };
    const observeTheme = new MutationObserver(() => {
      if (state === "ready")
        send({ method: "ui/notifications/host-context-changed", params: { theme: theme() } });
    });
    function receive(event: MessageEvent) {
      if (
        event.origin !== "null" ||
        event.source !== frame.current?.contentWindow ||
        state === "closed"
      )
        return;
      const message = event.data;
      if (message?.jsonrpc !== "2.0") return;
      if (
        state === "opening" &&
        message.method === "ui/initialize" &&
        message.id === 1 &&
        message.params?.protocolVersion === protocolVersion &&
        message.params?.appInfo?.name === "telemetry-explorer"
      ) {
        messages.push(message);
        state = "negotiating";
        send({
          id: message.id,
          result: {
            protocolVersion,
            hostInfo: { name: "genui-lab", version: "1.0.0" },
            hostCapabilities: { sandbox: { csp: resource._meta.ui.csp } },
            hostContext: { theme: theme(), displayMode: "inline", toolInfo: { tool } },
          },
        });
      } else if (
        state === "negotiating" &&
        message.method === "ui/notifications/initialized" &&
        message.id === undefined
      ) {
        messages.push(message);
        send({
          method: "ui/notifications/tool-input",
          params: { arguments: { vehicleId: telemetry.vehicleId } },
        });
        send({ method: "ui/notifications/tool-result", params: toolResult(telemetry) });
        state = "ready";
        onMount({
          resource: { uri: resource.uri, mimeType: resource.mimeType, _meta: resource._meta },
          sandbox,
          messages,
        });
        window.clearTimeout(timeout);
        observeTheme.observe(document.documentElement, {
          attributes: true,
          attributeFilter: ["class"],
        });
        setPhase("ready");
      }
    }
    window.addEventListener("message", receive);
    element.src = url;
    return () => {
      window.clearTimeout(timeout);
      observeTheme.disconnect();
      window.removeEventListener("message", receive);
      URL.revokeObjectURL(url);
    };
  }, [representation, onMount]);

  return (
    <section aria-label="MCP App" data-testid="mcp-explorer">
      <p className="mb-2 font-mono text-xs text-[var(--color-accent)]">
        MCP App · Read-only sandbox
      </p>
      {phase === "opening" && <p role="status">Connecting to the explorer…</p>}
      {phase === "failed" && (
        <p role="alert">Explorer unavailable. Run again or switch to Tool UI.</p>
      )}
      <iframe
        ref={frame}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        title="Telemetry explorer"
        hidden={phase !== "ready"}
        className="h-[34rem] w-full rounded-md border border-[var(--color-line)]"
      />
    </section>
  );
}
