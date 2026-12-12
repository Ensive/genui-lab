import type { Anomaly, Metric, SourceReference, TelemetryAnalysis } from "@genui-lab/domain";
import { type DeclarativeRepresentation, DeclarativeSchema } from "@genui-lab/experiment-core";
import {
  type ComponentRegistry,
  type ComponentRenderProps,
  JSONUIProvider,
  Renderer,
} from "@json-render/react";
import { Badge } from "@/components/ui/badge";
import { OpenUiReport } from "./OpenUiReport";

type Overview = Pick<TelemetryAnalysis, "title" | "status" | "summary">;
function Summary({ title, status, summary }: Overview) {
  return (
    <section className="space-y-2 sm:col-span-2">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <Badge tone={status}>{status}</Badge>
      </div>
      <p className="text-sm leading-relaxed text-[var(--color-ink-muted)]">{summary}</p>
    </section>
  );
}
function Evidence({ id, label, detail }: Pick<SourceReference, "id" | "label" | "detail">) {
  return (
    <div
      data-component-id={id}
      className="border-t border-[var(--color-line)] pt-3 text-xs sm:col-span-2"
    >
      <p className="font-semibold">{label}</p>
      <p className="mt-1 text-[var(--color-ink-muted)]">{detail}</p>
    </div>
  );
}
function Interval({ id, start, end, severity, description }: Anomaly) {
  return (
    <section
      data-component-id={id}
      className="space-y-2 rounded-md border border-[var(--color-line)] p-3 text-sm sm:col-span-2"
    >
      <Badge tone={severity}>{severity}</Badge>
      <p>{description}</p>
      <p className="font-mono text-xs">
        <time dateTime={start}>{start}</time> → <time dateTime={end}>{end}</time>
      </p>
    </section>
  );
}

const registry: ComponentRegistry = {
  Stack: ({ children }) => <div className="grid gap-3 sm:grid-cols-2">{children}</div>,
  Overview: ({ element }: ComponentRenderProps<Overview>) => <Summary {...element.props} />,
  Alert: ({ element }: ComponentRenderProps<Anomaly>) => <Interval {...element.props} />,
  Source: ({ element }: ComponentRenderProps<SourceReference>) => <Evidence {...element.props} />,
  Metric: ({ element: { props } }: ComponentRenderProps<Metric>) => (
    <div data-component-id={props.id} className="rounded-md border border-[var(--color-line)] p-3">
      <p className="text-xs text-[var(--color-ink-muted)]">{props.label}</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-lg">
          {props.value} {props.unit}
        </span>
        {props.status && <Badge tone={props.status}>{props.status}</Badge>}
      </div>
    </div>
  ),
};

type Surface = Extract<DeclarativeRepresentation, { kind: "a2ui" }>;
function SurfaceView({ messages }: Surface) {
  const [, layout, update] = messages;
  const [column, ...nodes] = layout.updateComponents.components;
  const model = update.updateDataModel.value;
  // The decoder checks the complete batch, including each allowed data binding.
  return (
    <div className="space-y-5" data-surface-id={update.updateDataModel.surfaceId}>
      {column.children.map((id) => {
        const node = nodes.find((entry) => entry.id === id);
        switch (node?.component) {
          case "Overview":
            return <Summary key={id} {...model} />;
          case "Timeline":
            return (
              <section key={id} className="space-y-2">
                <h3 className="text-sm font-semibold">Deviation timeline</h3>
                {model.anomalies.length === 0 ? (
                  <p className="text-sm">No deviations detected.</p>
                ) : (
                  model.anomalies.map((anomaly) => <Interval key={anomaly.id} {...anomaly} />)
                )}
              </section>
            );
          case "DataTable":
            return (
              <table key={id} className="w-full text-left text-sm">
                <caption className="mb-2 text-left font-semibold">Telemetry readings</caption>
                <thead>
                  <tr>
                    <th scope="col">Metric</th>
                    <th scope="col" className="text-right">
                      Value
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {model.metrics.map((m) => (
                    <tr
                      key={m.id}
                      data-component-id={m.id}
                      className="border-t border-[var(--color-line)]"
                    >
                      <th scope="row" className="py-2 font-normal">
                        {m.label}
                      </th>
                      <td className="text-right font-mono whitespace-nowrap">
                        {m.value} {m.unit}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            );
          case "SourceList":
            return (
              <div key={id} className="space-y-2">
                {model.sources.map((source) => (
                  <Evidence key={source.id} {...source} />
                ))}
              </div>
            );
          default:
            throw new Error("Unresolved component in the A2UI surface");
        }
      })}
    </div>
  );
}

export function DeclarativeRenderer({ representation }: { representation: unknown }) {
  const parsed = DeclarativeSchema.safeParse(representation);
  if (!parsed.success)
    return (
      <p role="alert">
        Incomplete or invalid representation. Check the inspector and run the experiment again.
      </p>
    );
  const payload = parsed.data;
  return (
    <div className="min-w-0 [overflow-wrap:anywhere]" data-testid={`${payload.kind}-result`}>
      {payload.kind === "json-render" ? (
        <JSONUIProvider registry={registry}>
          <Renderer spec={payload.spec} registry={registry} />
        </JSONUIProvider>
      ) : payload.kind === "a2ui" ? (
        <SurfaceView {...payload} />
      ) : (
        <OpenUiReport program={payload.program} />
      )}
    </div>
  );
}
