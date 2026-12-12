import {
  AnomalySchema,
  MetricSchema,
  SourceReferenceSchema,
  type TelemetryAnalysis,
} from "@genui-lab/domain";
import { z } from "zod";

const catalogId = "https://genui.ensive.dev/catalogs/telemetry-001/v1";
const version = "v0.9.1";
const protocol = z.literal(version);
const surface = z.string().min(1);
const readings = z
  .strictObject({
    title: z.string().min(1),
    status: z.enum(["normal", "warning", "critical"]),
    summary: z.string().min(1),
    metrics: z.array(MetricSchema.strict()),
    anomalies: z.array(AnomalySchema.strict()),
    sources: z.array(SourceReferenceSchema.strict()),
  })
  .refine(({ metrics, anomalies, sources }) => {
    const items = [...metrics, ...anomalies, ...sources];
    return new Set(items.map((item) => item.id)).size === items.length;
  }, "Duplicate bound item ID in A2UI surface");
const components = [
  { id: "root", component: "Column", children: ["overview", "intervals", "metrics", "sources"] },
  {
    id: "overview",
    component: "Overview",
    title: { path: "/title" },
    status: { path: "/status" },
    summary: { path: "/summary" },
  },
  { id: "intervals", component: "Timeline", items: { path: "/anomalies" } },
  { id: "metrics", component: "DataTable", rows: { path: "/metrics" } },
  { id: "sources", component: "SourceList", items: { path: "/sources" } },
] as const;

// A purpose-built catalog. Each binding is a fixed JSON Pointer, never an expression.
const binding = <T extends string>(path: T) => z.strictObject({ path: z.literal(path) });
const layout = z.tuple([
  z.strictObject({
    id: z.literal("root"),
    component: z.literal("Column"),
    children: z
      .array(z.enum(["overview", "intervals", "metrics", "sources"]))
      .length(4)
      .refine((ids) => new Set(ids).size === 4),
  }),
  z.strictObject({
    id: z.literal("overview"),
    component: z.literal("Overview"),
    title: binding("/title"),
    status: binding("/status"),
    summary: binding("/summary"),
  }),
  z.strictObject({
    id: z.literal("intervals"),
    component: z.literal("Timeline"),
    items: binding("/anomalies"),
  }),
  z.strictObject({
    id: z.literal("metrics"),
    component: z.literal("DataTable"),
    rows: binding("/metrics"),
  }),
  z.strictObject({
    id: z.literal("sources"),
    component: z.literal("SourceList"),
    items: binding("/sources"),
  }),
]);

export const A2uiSchema = z
  .strictObject({
    kind: z.literal("a2ui"),
    messages: z.tuple([
      z.strictObject({
        version: protocol,
        createSurface: z.strictObject({ surfaceId: surface, catalogId: z.literal(catalogId) }),
      }),
      z.strictObject({
        version: protocol,
        updateComponents: z.strictObject({ surfaceId: surface, components: layout }),
      }),
      z.strictObject({
        version: protocol,
        updateDataModel: z.strictObject({
          surfaceId: surface,
          path: z.literal("/"),
          value: readings,
        }),
      }),
    ]),
  })
  .refine(
    ({ messages: [a, b, c] }) =>
      a.createSurface.surfaceId === b.updateComponents.surfaceId &&
      a.createSurface.surfaceId === c.updateDataModel.surfaceId,
    "Surface ID changed during a batch",
  );

export function toA2ui({
  id: surfaceId,
  title,
  status,
  summary,
  metrics,
  anomalies,
  sources,
}: TelemetryAnalysis) {
  return A2uiSchema.parse({
    kind: "a2ui",
    messages: [
      { version, createSurface: { surfaceId, catalogId } },
      { version, updateComponents: { surfaceId, components } },
      {
        version,
        updateDataModel: {
          surfaceId,
          path: "/",
          value: { title, status, summary, metrics, anomalies, sources },
        },
      },
    ],
  });
}
