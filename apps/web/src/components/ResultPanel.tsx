import type { ExperimentRun } from "@genui-lab/experiment-core";
import type { ToolUiRepresentation } from "@genui-lab/ui-contract";
import { Component, lazy, type ReactNode, Suspense, useLayoutEffect } from "react";
import type { McpMountEvidence } from "@/mcp/resource";

const Markdown = lazy(async () => ({
  default: (await import("./renderers/MarkdownRenderer")).MarkdownRenderer,
}));
const Tool = lazy(async () => ({
  default: (await import("./renderers/ToolUiRenderer")).ToolUiRenderer,
}));
const Assistant = lazy(async () => ({
  default: (await import("./renderers/AssistantEmbed")).AssistantEmbed,
}));
const Declarative = lazy(async () => ({
  default: (await import("./renderers/DeclarativeRenderer")).DeclarativeRenderer,
}));
const Explorer = lazy(async () => ({
  default: (await import("./renderers/McpExplorer")).McpExplorer,
}));

class RendererBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">This view failed to render. Inspect the payload or run another view.</p>
    ) : (
      this.props.children
    );
  }
}
function Committed({ start, onCommit }: { start: number; onCommit: (ms: number) => void }) {
  useLayoutEffect(() => {
    onCommit(performance.now() - start);
  }, [onCommit, start]);
  return null;
}
export function ResultPanel({
  run,
  assistant,
  start,
  onCommit,
  onMount,
}: {
  onMount: (mount: McpMountEvidence) => void;
  run: ExperimentRun | null;
  assistant: boolean;
  start: number;
  onCommit: (ms: number) => void;
}) {
  if (!run)
    return (
      <div className="mx-auto max-w-md space-y-3 px-6 py-14 text-center">
        <svg
          className="mx-auto h-16 w-40 text-[var(--color-accent)]"
          viewBox="0 0 160 64"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
        >
          <rect x="2" y="6" width="43" height="52" rx="4" />
          <path d="M10 19h27m-27 8h19m-19 8h24m-24 8h16M53 32h17m-5-5 5 5-5 5" />
          <rect x="78" y="6" width="80" height="52" rx="4" />
          <path d="M88 46h60M88 17v29m4-8 12-6 10 2 8-14 12 1 11 11" strokeWidth="1.7" />
        </svg>
        <h3 className="font-semibold">One task, six ways to present it</h3>
        <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">
          Choose a representation and run the experiment. Inspect the data, payload and events, then
          switch views to compare.
        </p>
      </div>
    );
  if (run.status === "error" || !run.representation || !run.domainResult)
    return (
      <p className="p-5" role="alert">
        {run.error ?? "No result was produced."}
      </p>
    );
  const { mode, payload } = run.representation;
  const ToolView = assistant ? Assistant : Tool;
  return (
    <div className="min-w-0 p-4 sm:p-5">
      <RendererBoundary key={run.id}>
        <Suspense fallback={<p role="status">Loading renderer…</p>}>
          {mode === "markdown" ? (
            <Markdown markdown={String(payload)} />
          ) : mode === "tool-ui" ? (
            <ToolView representation={payload as ToolUiRepresentation} />
          ) : mode === "mcp-app" ? (
            <Explorer representation={payload} onMount={onMount} />
          ) : (
            <Declarative representation={payload} />
          )}
          <Committed start={start} onCommit={onCommit} />
        </Suspense>
      </RendererBoundary>
    </div>
  );
}
