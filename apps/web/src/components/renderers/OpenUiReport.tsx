import {
  createLibrary,
  createParser,
  defineComponent,
  Renderer,
  useRenderNode,
} from "@openuidev/react-lang";
import { z } from "zod";
import { Badge } from "@/components/ui/badge";

const reading = defineComponent({
  name: "Reading",
  description: "A single measured value and unit",
  props: z.object({ id: z.string(), label: z.string(), value: z.number(), unit: z.string() }),
  component: ({ props }) => (
    <div
      className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--color-line)] py-2 text-sm"
      data-component-id={props.id}
    >
      <span>{props.label}</span>
      <strong className="font-mono font-medium">
        {props.value} {props.unit}
      </strong>
    </div>
  ),
});
const interval = defineComponent({
  name: "Interval",
  description: "An observed battery deviation window",
  props: z.object({
    id: z.string(),
    start: z.string(),
    end: z.string(),
    description: z.string(),
    severity: z.enum(["warning", "critical"]),
  }),
  component: ({ props }) => (
    <section
      data-component-id={props.id}
      className="my-3 space-y-2 border-l-2 border-[var(--color-accent)] pl-3 text-sm"
    >
      <Badge tone={props.severity}>{props.severity}</Badge>
      <p>{props.description}</p>
      <p className="font-mono text-xs">
        {props.start} → {props.end}
      </p>
    </section>
  ),
});
const source = defineComponent({
  name: "Source",
  description: "Origin of the synthetic data",
  props: z.object({ id: z.string(), label: z.string(), detail: z.string() }),
  component: ({ props }) => (
    <footer
      data-component-id={props.id}
      className="mt-4 text-xs leading-relaxed text-[var(--color-ink-muted)]"
    >
      {props.label} · {props.detail}
    </footer>
  ),
});
const report = defineComponent({
  name: "Report",
  description: "Telemetry findings with named evidence",
  props: z.object({
    title: z.string(),
    summary: z.string(),
    status: z.enum(["normal", "warning", "critical"]),
    items: z.array(z.union([reading.ref, interval.ref, source.ref])),
  }),
  component: function Report({ props }) {
    const renderNode = useRenderNode();
    return (
      <article>
        <Badge tone={props.status}>{props.status}</Badge>
        <h2 className="my-2 text-lg font-semibold tracking-tight">{props.title}</h2>
        <p className="mb-4 text-sm leading-relaxed text-[var(--color-ink-muted)]">
          {props.summary}
        </p>
        {renderNode(props.items)}
      </article>
    );
  },
});
const library = createLibrary({ root: "Report", components: [report, reading, interval, source] });
const schema = library.toJSONSchema();
export function OpenUiReport({ program }: { program: string }) {
  const { root, meta } = createParser(schema, library.root).parse(program);
  if (
    !root ||
    meta.incomplete ||
    meta.errors.length ||
    meta.unresolved.length ||
    meta.orphaned.length
  ) {
    return (
      <p role="alert">OpenUI could not resolve the report. Inspect the expression and retry.</p>
    );
  }
  return <Renderer library={library} response={program} isStreaming={false} />;
}
