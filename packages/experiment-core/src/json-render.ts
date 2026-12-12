import {
  AnomalySchema,
  MetricSchema,
  SourceReferenceSchema,
  type TelemetryAnalysis,
} from "@genui-lab/domain";
import { z } from "zod";

const element = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("Stack"),
    props: z.strictObject({}),
    children: z.array(z.string()).min(1),
  }),
  z.strictObject({
    type: z.literal("Overview"),
    props: z.strictObject({
      title: z.string().min(1),
      status: z.enum(["critical", "warning", "normal"]),
      summary: z.string().min(1),
    }),
  }),
  z.strictObject({ type: z.literal("Metric"), props: MetricSchema.strict() }),
  z.strictObject({ type: z.literal("Alert"), props: AnomalySchema.strict() }),
  z.strictObject({ type: z.literal("Source"), props: SourceReferenceSchema.strict() }),
]);

// Only a single Stack is admitted. No actions, directives or recursive graphs.
export const JsonRenderSchema = z
  .strictObject({
    kind: z.literal("json-render"),
    spec: z.strictObject({
      root: z.literal("root"),
      elements: z.record(z.string().min(1), element),
    }),
  })
  .refine(({ spec: { elements } }) => {
    const root = elements.root;
    if (root?.type !== "Stack" || elements.overview?.type !== "Overview") return false;
    return (
      new Set(root.children).size === root.children.length &&
      root.children.length === Object.keys(elements).length - 1 &&
      root.children.every((id) => {
        const child = elements[id];
        return (
          Object.hasOwn(elements, id) &&
          child &&
          child.type !== "Stack" &&
          (child.type === "Overview" ? id === "overview" : child.props.id === id)
        );
      })
    );
  }, "Invalid element identity or reference in json-render catalog");

export function toJsonRender({
  title,
  status,
  summary,
  metrics,
  anomalies,
  sources,
}: TelemetryAnalysis) {
  const leaves = [
    ["overview", { type: "Overview", props: { title, status, summary } }],
    ...anomalies.map((props) => [props.id, { type: "Alert", props }] as const),
    ...metrics.map((props) => [props.id, { type: "Metric", props }] as const),
    ...sources.map((props) => [props.id, { type: "Source", props }] as const),
  ] as const;
  return JsonRenderSchema.parse({
    kind: "json-render",
    spec: {
      root: "root",
      elements: {
        ...Object.fromEntries(leaves),
        root: { type: "Stack", props: {}, children: leaves.map(([id]) => id) },
      },
    },
  });
}
