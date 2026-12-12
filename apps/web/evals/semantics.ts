import type { TelemetryAnalysis } from "@genui-lab/domain";
import {
  A2uiSchema,
  JsonRenderSchema,
  OpenUiSchema,
  type RenderMode,
} from "@genui-lab/experiment-core";
import { ToolUiRepresentationSchema, type UiNode } from "@genui-lab/ui-contract";
import { expect } from "vitest";

function checkMarkdown(payload: unknown, analysis: TelemetryAnalysis) {
  if (typeof payload !== "string") throw new Error("Missing Markdown report");
  const lines = payload.split("\n");
  expect(lines).toContain(`# ${analysis.title}`);
  expect(lines).toContain(`**Status:** ${analysis.status}`);
  expect(lines).toContain(analysis.summary);
  for (const a of analysis.anomalies) {
    expect(lines).toContain(`### ${a.id}`);
    expect(lines).toContain(`- Severity: **${a.severity}**`);
    expect(lines).toContain(`- Interval: ${a.start} → ${a.end}`);
    expect(lines).toContain(`- Extreme: ${a.peakValue} ${a.unit}`);
  }
  for (const m of analysis.metrics) {
    const tone = m.status ? ` (${m.status})` : "";
    expect(lines).toContain(`- **${m.label}** (\`${m.id}\`): ${m.value} ${m.unit}${tone}`);
  }
  for (const s of analysis.sources) {
    expect(lines).toContain(`- **${s.label}** (\`${s.id}\`): ${s.detail}`);
  }
}

function checkToolUi(payload: unknown, analysis: TelemetryAnalysis) {
  const { root } = ToolUiRepresentationSchema.parse(payload);
  const leaves: UiNode[] = [];
  function visit(node: UiNode) {
    if ("children" in node) node.children.forEach(visit);
    else leaves.push(node);
  }
  visit(root);
  const { title, status, summary, metrics, anomalies, sources, series } = analysis;
  expect(leaves).toContainEqual(expect.objectContaining({ kind: "Heading", text: title }));
  expect(leaves).toContainEqual(expect.objectContaining({ kind: "Text", text: summary }));
  expect(leaves.find((n) => n.kind === "Status")).toMatchObject({ label: status, tone: status });
  expect(leaves.filter((n) => n.kind === "Metric")).toMatchObject(
    metrics.map(({ status, ...reading }) => ({ ...reading, tone: status })),
  );
  expect(leaves.filter((n) => n.kind === "Alert")).toMatchObject(
    anomalies.map(({ id, severity, description, start, end }) => ({
      id,
      tone: severity,
      body: `${description} Interval ${start} → ${end}.`,
    })),
  );
  expect(leaves.find((n) => n.kind === "TimeSeriesChart")).toMatchObject({
    series,
    highlight: { start: anomalies[0]?.start, end: anomalies[0]?.end },
  });
  expect(leaves.find((n) => n.kind === "SourceList")).toMatchObject({
    items: sources.map(({ id, label, detail }) => ({ id, label, detail })),
  });
}

function checkOpenUi(payload: unknown, analysis: TelemetryAnalysis) {
  // The profile validates every reference and restricts arguments to JSON literals.
  const { program } = OpenUiSchema.parse(payload);
  const [report, ...definitions] = program.split("\n");
  if (!report) throw new Error("Missing OpenUI report");
  const header = report.slice("root = Report(".length, report.lastIndexOf(", ["));
  expect(JSON.parse(`[${header}]`)).toEqual([analysis.title, analysis.summary, analysis.status]);
  const calls = definitions.map((line) => {
    const call = line.slice(line.indexOf(" = ") + 3);
    const open = call.indexOf("(");
    return [call.slice(0, open), ...JSON.parse(`[${call.slice(open + 1, -1)}]`)];
  });
  expect(calls).toEqual([
    ...analysis.anomalies.map((a) => ["Interval", a.id, a.start, a.end, a.description, a.severity]),
    ...analysis.metrics.map((m) => ["Reading", m.id, m.label, m.value, m.unit]),
    ...analysis.sources.map((s) => ["Source", s.id, s.label, s.detail]),
  ]);
}

export function checkRepresentation(
  mode: RenderMode,
  payload: unknown,
  analysis: TelemetryAnalysis,
) {
  const { title, status, summary, metrics, anomalies, sources } = analysis;
  switch (mode) {
    case "markdown":
      return checkMarkdown(payload, analysis);
    case "tool-ui":
      return checkToolUi(payload, analysis);
    case "json-render": {
      const { elements } = JsonRenderSchema.parse(payload).spec;
      expect(elements.overview?.props).toEqual({ title, status, summary });
      for (const props of metrics) expect(elements[props.id]).toEqual({ type: "Metric", props });
      for (const props of anomalies) expect(elements[props.id]).toEqual({ type: "Alert", props });
      for (const props of sources) expect(elements[props.id]).toEqual({ type: "Source", props });
      expect(Object.keys(elements)).toHaveLength(
        2 + metrics.length + anomalies.length + sources.length,
      );
      return;
    }
    case "a2ui": {
      const [, , { updateDataModel }] = A2uiSchema.parse(payload).messages;
      expect(updateDataModel.surfaceId).toBe(analysis.id);
      expect(updateDataModel.value).toEqual({
        title,
        status,
        summary,
        metrics,
        anomalies,
        sources,
      });
      return;
    }
    case "openui":
      return checkOpenUi(payload, analysis);
    case "mcp-app":
      expect(payload).toEqual({ kind: "mcp-app", analysis });
      return;
    default:
      throw new Error(`Unhandled render mode: ${mode satisfies never}`);
  }
}
