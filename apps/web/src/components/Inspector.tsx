import type { ExperimentRun, RouteDecision } from "@genui-lab/experiment-core";
import { useState } from "react";
import { cn } from "@/lib/cn";
import type { McpMountEvidence } from "@/mcp/resource";
import { Badge } from "./ui/badge";

type InspectorTab =
  | "run"
  | "domain"
  | "representation"
  | "protocol"
  | "shared-state"
  | "lab-lifecycle"
  | "metrics";

interface InspectorProps {
  mount: McpMountEvidence | null;
  run: ExperimentRun | null;
  protocolEvents?: { id: string; event: { type: string } }[];
  sharedState?: unknown;
  route?: RouteDecision;
  intent?: string;
  renderMs: number | null;
  usage: {
    inputTokens: number | null;
    outputTokens: number | null;
    cost: number | null;
    ttftMs: number | null;
  };
}

const TABS: { id: InspectorTab; label: string }[] = [
  { id: "run", label: "Run" },
  { id: "domain", label: "Domain result" },
  { id: "representation", label: "Representation" },
  { id: "protocol", label: "Protocol" },
  { id: "shared-state", label: "Shared state" },
  { id: "lab-lifecycle", label: "Lab lifecycle" },
  { id: "metrics", label: "Timing" },
];

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="overflow-auto rounded-md border border-[var(--color-line)] bg-[var(--color-panel-muted)] p-3 font-mono text-[11px] leading-relaxed text-[var(--color-ink)]">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

export function Inspector({
  mount,
  run,
  protocolEvents = [],
  sharedState = null,
  route,
  intent,
  renderMs,
  usage,
}: InspectorProps) {
  const [tab, setTab] = useState<InspectorTab>("run");

  return (
    <section className="flex h-full min-h-0 flex-col" aria-label="Inspector">
      <div className="border-b border-[var(--color-line)] px-3 pt-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-ink-muted)]">
          Inspector
        </p>
        <div role="tablist" aria-label="Inspector sections" className="flex flex-wrap gap-1 pb-2">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`tab-${item.id}`}
              tabIndex={tab === item.id ? 0 : -1}
              aria-controls="inspector-panel"
              onKeyDown={(e) => {
                const index = TABS.findIndex((t) => t.id === item.id);
                const next = (
                  {
                    ArrowLeft: index - 1,
                    ArrowRight: index + 1,
                    Home: 0,
                    End: TABS.length - 1,
                  } as Record<string, number>
                )[e.key];
                if (next === undefined) return;
                e.preventDefault();
                const target = TABS[(next + TABS.length) % TABS.length];
                if (target) {
                  setTab(target.id);
                  document.getElementById(`tab-${target.id}`)?.focus();
                }
              }}
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded px-2 py-1 text-xs font-medium",
                tab === item.id
                  ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                  : "text-[var(--color-ink-muted)] hover:bg-[var(--color-panel-muted)]",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="min-h-0 flex-1 overflow-auto p-3"
        role="tabpanel"
        id="inspector-panel"
        aria-labelledby={`tab-${tab}`}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to scroll this tab panel.
        tabIndex={0}
        key={tab}
      >
        {!run && tab !== "protocol" && tab !== "shared-state" ? (
          <p className="text-sm text-[var(--color-ink-muted)]">
            Run an experiment to populate run metadata, domain result, representation, lab
            lifecycle, and timing. Use the Protocol tab to follow the selected agent.
          </p>
        ) : tab === "run" && run ? (
          <dl className="space-y-3 text-sm" data-testid="inspector-run">
            <div>
              <dt className="text-xs text-[var(--color-ink-muted)]">Run ID</dt>
              <dd className="font-mono">{run.id}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-ink-muted)]">Render mode</dt>
              <dd className="font-mono">{run.request.renderMode}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-ink-muted)]">Status</dt>
              <dd>
                <Badge
                  tone={
                    run.status === "completed"
                      ? "normal"
                      : run.status === "error"
                        ? "critical"
                        : "info"
                  }
                >
                  {run.status}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-ink-muted)]">Started</dt>
              <dd className="font-mono text-xs">{run.startedAt}</dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--color-ink-muted)]">Duration</dt>
              <dd className="font-mono">{run.durationMs?.toFixed(2) ?? "—"} ms</dd>
            </div>
            {route && (
              <div data-testid="route-decision">
                <dt className="lab-label">Routing decision</dt>
                <dd>
                  {route.strategy} → {route.selected}
                </dd>
                {intent && <dd className="my-1 italic">{intent}</dd>}
                <dd>{route.reason}</dd>
                <dd className="font-mono text-xs">{route.elapsedMs.toFixed(2)} ms</dd>
                {route.confidence !== null && (
                  <dd>Uncalibrated probability {route.confidence.toFixed(3)}</dd>
                )}
              </div>
            )}
            <div>
              <dt className="lab-label">Payload size</dt>
              <dd>{run.representation?.byteLength ?? "—"} bytes</dd>
            </div>
          </dl>
        ) : tab === "domain" && run ? (
          <div data-testid="inspector-domain">
            {run.domainResult ? <JsonBlock value={run.domainResult} /> : <p>No domain result.</p>}
          </div>
        ) : tab === "representation" && run ? (
          <div data-testid="inspector-representation" className="space-y-2">
            <p className="text-xs text-[var(--color-ink-muted)]">
              Raw representation payload for mode{" "}
              <span className="font-mono">{run.representation?.mode ?? "—"}</span>
            </p>
            {mount && run.representation?.mode === "mcp-app" && (
              <div data-testid="mcp-host-evidence" className="space-y-1">
                <p className="break-all font-mono text-xs">{mount.resource.uri}</p>
                <details>
                  <summary className="cursor-pointer text-sm">Host messages</summary>
                  <JsonBlock value={mount} />
                </details>
              </div>
            )}
            {run.representation ? (
              typeof run.representation.payload === "string" ? (
                <pre className="overflow-auto rounded-md border border-[var(--color-line)] bg-[var(--color-panel-muted)] p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                  {run.representation.payload}
                </pre>
              ) : (
                <JsonBlock value={run.representation.inspectable} />
              )
            ) : (
              <p>No representation.</p>
            )}
          </div>
        ) : tab === "protocol" ? (
          <div className="space-y-2" data-testid="inspector-protocol">
            <p className="text-xs text-[var(--color-ink-muted)]">
              Raw AG-UI protocol events. Distinct from lab lifecycle — both may include{" "}
              <code>RUN_STARTED</code>.
            </p>
            {protocolEvents.length === 0 ? (
              <p className="text-sm text-[var(--color-ink-muted)]">No protocol events yet.</p>
            ) : (
              <ol className="space-y-2 font-mono text-[11px]">
                {protocolEvents.map(({ id, event }) => {
                  return (
                    <li key={id} className="rounded border border-[var(--color-line)] px-2 py-1.5">
                      <span className="text-[var(--color-accent)]">{event.type}</span>
                      <pre className="mt-1 overflow-auto whitespace-pre-wrap text-[10px] text-[var(--color-ink-muted)]">
                        {JSON.stringify(event, null, 2)}
                      </pre>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        ) : tab === "shared-state" ? (
          <div data-testid="inspector-shared-state" className="space-y-2">
            <p className="text-xs text-[var(--color-ink-muted)]">
              AG-UI shared state (snapshot/delta). Not authoritative domain analysis.
            </p>
            {sharedState ? (
              <JsonBlock value={sharedState} />
            ) : (
              <p className="text-sm text-[var(--color-ink-muted)]">No shared state yet.</p>
            )}
          </div>
        ) : tab === "lab-lifecycle" && run ? (
          <div className="space-y-2">
            <p className="text-xs text-[var(--color-ink-muted)]">
              Lab lifecycle events from experiment-core (not AG-UI).
            </p>
            <ol className="space-y-2 font-mono text-[11px]" data-testid="inspector-events">
              {run.events.map((event) => (
                <li
                  key={event.id}
                  className="grid grid-cols-[4.5rem_1fr] gap-2 rounded border border-[var(--color-line)] px-2 py-1.5"
                >
                  <span className="text-[var(--color-ink-muted)]">
                    +{event.offsetMs.toFixed(1)}ms
                  </span>
                  <span>
                    {event.type}
                    {event.message ? (
                      <span className="block text-[var(--color-ink-muted)]">{event.message}</span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ) : tab === "metrics" && run ? (
          <div className="space-y-4 text-sm" data-testid="inspector-metrics">
            <dl className="space-y-3">
              <div>
                <dt className="text-xs text-[var(--color-ink-muted)]">domainAnalysisMs</dt>
                <dd className="font-mono">{run.metrics.domainAnalysisMs?.toFixed(2) ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-ink-muted)]">representationMs</dt>
                <dd className="font-mono">{run.metrics.representationMs?.toFixed(2) ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-ink-muted)]">totalRunMs</dt>
                <dd className="font-mono">{run.metrics.totalRunMs?.toFixed(2) ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--color-ink-muted)]">
                  Host commit including lazy loading
                </dt>
                <dd className="font-mono">
                  {renderMs === null ? "not measured" : `${renderMs.toFixed(2)} ms`}
                </dd>
              </div>
            </dl>
            <div className="rounded-md border border-dashed border-[var(--color-line)] p-3 text-xs leading-relaxed text-[var(--color-ink-muted)]">
              <p className="font-medium text-[var(--color-ink)]">Measurement notes</p>
              <p className="mt-1">
                Host time ends at the React commit. Inner frames and browser paint may finish later.
                Missing provider values remain null.
              </p>
              <dl className="mt-3 space-y-2 font-mono text-xs">
                {Object.entries({
                  ttftMs: usage.ttftMs,
                  inputTokens: usage.inputTokens,
                  outputTokens: usage.outputTokens,
                  costUsd: usage.cost,
                  ttfcMs: null,
                  ttiMs: null,
                  ttcMs: null,
                }).map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <dt>{label}</dt>
                    <dd>{value ?? "null"}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--color-ink-muted)]">Nothing to show for this tab yet.</p>
        )}
      </div>
    </section>
  );
}
