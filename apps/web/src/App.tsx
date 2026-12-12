import {
  type ExperimentRun,
  RENDER_MODES,
  type RenderMode,
  type RouteDecision,
  routeIntent,
  runExperiment,
  type Strategy,
} from "@genui-lab/experiment-core";
import {
  CANONICAL_EXPERIMENT_ID,
  CANONICAL_GENERATED_AT,
  CANONICAL_TASK,
  TELEMETRY_DEMO_001,
} from "@genui-lab/fixtures";
import { useCallback, useEffect, useState } from "react";
import { Inspector } from "@/components/Inspector";
import { ModeSelector } from "@/components/ModeSelector";
import { ResultPanel } from "@/components/ResultPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { applyTheme, getInitialTheme } from "@/lib/theme";
import { useTelemetryAgent } from "@/lib/useTelemetryAgent";
import type { McpMountEvidence } from "@/mcp/resource";

export function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [mode, setMode] = useState<RenderMode>("markdown");
  const [strategy, setStrategy] = useState<Strategy>("manual");
  const [intent, setIntent] = useState("Plot battery vs ambient readings");
  const [assistant, setAssistant] = useState(false);
  const [last, setLast] = useState<{
    run: ExperimentRun;
    route: RouteDecision;
    assistant: boolean;
    start: number;
    intent: string;
  } | null>(null);
  const [mount, setMount] = useState<McpMountEvidence | null>(null);
  const [renderMs, setRenderMs] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const agent = useTelemetryAgent();
  const busy = running || agent.busy;
  const run = last?.run ?? null;
  const selected = RENDER_MODES.find((m) => m.id === run?.request.renderMode);
  useEffect(() => applyTheme(theme), [theme]);
  const focusDecision = useCallback((element: HTMLParagraphElement | null) => element?.focus(), []);
  const onCommit = useCallback((ms: number) => setRenderMs(ms), []);
  function clearRun() {
    setLast(null);
    setMount(null);
    setError("");
    agent.reset();
    setRenderMs(null);
  }
  async function start() {
    if (busy) return;
    clearRun();
    setRunning(true);
    try {
      const route = routeIntent(strategy, intent, mode);
      const next = await runExperiment(
        {
          experimentId: CANONICAL_EXPERIMENT_ID,
          task: CANONICAL_TASK,
          renderMode: route.selected,
          vehicleId: TELEMETRY_DEMO_001.vehicleId,
        },
        { fixture: TELEMETRY_DEMO_001, generatedAt: CANONICAL_GENERATED_AT },
      );
      setLast({
        run: next,
        route,
        assistant: strategy === "manual" && assistant && route.selected === "tool-ui",
        start: performance.now(),
        intent: strategy === "manual" ? "" : intent,
      });
      if (next.domainResult) await agent.run(next.domainResult);
    } catch {
      setError("Experiment interrupted. Choose a view and try again.");
    } finally {
      setRunning(false);
    }
  }
  return (
    <div className="mx-auto max-w-[1580px] px-3 py-4 sm:px-6 lg:py-6">
      <header className="mb-3 sm:mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <svg
            className="size-10 text-[var(--color-accent)]"
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
          >
            <rect x="1" y="1" width="38" height="38" rx="10" fill="currentColor" />
            <path
              d="M7 21h6l4-10 5 18 4-10h7"
              stroke="var(--color-panel)"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">GenUI Lab</h1>
            <p className="hidden text-xs text-[var(--color-ink-muted)] sm:block">
              Instrumented UI architecture lab
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <a
            className="text-sm underline-offset-4 hover:underline"
            href="https://github.com/Ensive/genui-lab"
          >
            GitHub ↗
          </a>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          >
            {theme === "dark" ? "Light" : "Dark"}
          </Button>
        </div>
      </header>
      <section
        className="lab-panel mb-4 flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
        aria-labelledby="task"
      >
        <div className="min-w-0 flex-1 basis-96">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium uppercase tracking-wide text-[var(--color-accent)]">
              Telemetry 001
            </span>
            <span className="text-xs text-[var(--color-ink-muted)]">
              Synthetic · {TELEMETRY_DEMO_001.samples.length} samples
            </span>
          </div>
          <h2 id="task" className="mt-2 max-w-3xl text-base font-medium leading-snug sm:text-lg">
            {CANONICAL_TASK}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={start} disabled={busy} data-testid="run-experiment">
            {busy ? "Running…" : "Run experiment"}{" "}
            <span className="ml-3" aria-hidden="true">
              →
            </span>
          </Button>
          {agent.busy && agent.source === "live" && (
            <Button variant="outline" onClick={agent.cancel}>
              Cancel
            </Button>
          )}
        </div>
      </section>
      <div className="lab-shell">
        <aside className="lab-panel space-y-4 p-4" aria-label="Experiment controls">
          <label className="block">
            <span className="lab-label">Routing</span>
            <select
              className="lab-select w-full"
              disabled={busy}
              value={strategy}
              onChange={(event) => {
                clearRun();
                setStrategy(event.target.value as Strategy);
              }}
            >
              <option value="manual">Manual</option>
              <option value="rules">Rules</option>
              <option value="classifier">Local classifier</option>
            </select>
          </label>
          {strategy === "manual" ? (
            <>
              <ModeSelector
                value={mode}
                disabled={busy}
                onChange={(id) => {
                  clearRun();
                  setMode(id);
                }}
              />
              {mode === "tool-ui" && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={assistant}
                    disabled={busy}
                    onChange={(e) => {
                      clearRun();
                      setAssistant(e.target.checked);
                    }}
                  />
                  Embed assistant-ui
                </label>
              )}
            </>
          ) : (
            <label className="block">
              <span className="lab-label">Presentation intent</span>
              <textarea
                className="lab-select w-full resize-y"
                rows={3}
                disabled={busy}
                value={intent}
                maxLength={240}
                onChange={(e) => {
                  if (last) clearRun();
                  setIntent(e.target.value);
                }}
              />
              <span className="text-xs text-[var(--color-ink-muted)]">
                Only the view changes. Try “brief summary” or “interactive explorer”.
              </span>
            </label>
          )}
          <div className="space-y-2 border-t border-[var(--color-line)] pt-4">
            <label>
              <span className="lab-label">AG-UI source</span>
              <select
                disabled={busy}
                className="lab-select w-full"
                value={agent.source}
                onChange={(e) => {
                  clearRun();
                  agent.setSource(e.target.value === "live" ? "live" : "fixture");
                }}
              >
                <option value="fixture">Fixture agent</option>
                {agent.liveAvailable ? (
                  <option value="live">Live agent</option>
                ) : (
                  <option value="unavailable" disabled>
                    Live agent · unavailable
                  </option>
                )}
              </select>
            </label>
            {agent.source === "fixture" ? (
              <p
                className="mt-2 text-xs leading-relaxed text-[var(--color-ink-muted)]"
                data-testid="ag-ui-fixture-badge"
              >
                Simulated AG-UI agent (fixture) · Offline
              </p>
            ) : (
              <Badge data-testid="agent-live">Live · {agent.model}</Badge>
            )}
          </div>
        </aside>
        <main className="lab-panel min-h-72 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-line)] px-4 py-3">
            <h2 className="text-sm font-semibold">
              Result{selected ? ` · ${selected.name}` : ""}
              {last?.assistant ? " / assistant-ui" : ""}
            </h2>
            {last && (
              <span className="font-mono text-xs text-[var(--color-ink-muted)]">{last.run.id}</span>
            )}
          </div>
          {(error || agent.error) && (
            <p role="alert" className="m-4 text-sm text-[var(--color-critical)]">
              {error || agent.error}
            </p>
          )}
          {last?.route.fallback && (
            <p role="status" className="m-4 text-sm">
              {last.route.reason}
            </p>
          )}
          {agent.pendingInterrupt && (
            <section
              aria-label="AG-UI interrupt"
              className="m-4 rounded-lg border border-[var(--color-warn)]/40 bg-[var(--color-warn-soft)] p-3"
              data-testid="ag-ui-interrupt"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-warn)]">
                Classification review
              </h3>
              <p className="my-2 text-sm">{agent.pendingInterrupt.message}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={busy}
                  data-testid="ag-ui-approve"
                  onClick={() => agent.resolveInterrupt(true)}
                >
                  Approve classification
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  data-testid="ag-ui-reject"
                  onClick={() => agent.resolveInterrupt(false)}
                >
                  Reject
                </Button>
              </div>
            </section>
          )}
          {agent.source === "fixture" &&
            last &&
            typeof agent.sharedState === "object" &&
            agent.sharedState &&
            "classificationApproved" in agent.sharedState && (
              <p
                role="status"
                data-testid="decision-status"
                ref={focusDecision}
                tabIndex={-1}
                className="m-4 text-sm"
              >
                Classification {agent.sharedState.classificationApproved ? "approved" : "rejected"}.
                Measured severity remains {last.run.domainResult?.status}.
              </p>
            )}
          {agent.source === "live" && last && (
            <section className="m-4 space-y-1 rounded-md bg-[var(--color-panel-muted)] p-3 text-sm">
              <h3 className="font-semibold">
                {agent.error && agent.text
                  ? "Incomplete model commentary"
                  : "Live model commentary"}
              </h3>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Check generated claims against the measured result below.
              </p>
              <p data-testid="live-commentary">
                {agent.text || (agent.busy ? "Waiting for model output…" : "No model output.")}
              </p>
            </section>
          )}
          <ResultPanel
            onMount={setMount}
            run={run}
            assistant={!!last?.assistant}
            start={last?.start ?? 0}
            onCommit={onCommit}
          />
        </main>
        <aside className="lab-panel lab-inspector" aria-label="Run evidence">
          <Inspector
            mount={mount}
            run={run}
            protocolEvents={agent.protocolEvents}
            sharedState={agent.sharedState}
            route={last?.route}
            intent={last?.intent}
            renderMs={renderMs}
            usage={agent.usage}
          />
        </aside>
      </div>
    </div>
  );
}
