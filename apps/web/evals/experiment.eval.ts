import { readFileSync, writeFileSync } from "node:fs";
import { analyzeTelemetry, type TelemetryAnalysis } from "@genui-lab/domain";
import { getAvailableAdapters, routeIntent, runExperiment } from "@genui-lab/experiment-core";
import {
  CANONICAL_EXPERIMENT_ID,
  CANONICAL_GENERATED_AT,
  CANONICAL_TASK,
  routingScenarios,
  TELEMETRY_DEMO_001,
} from "@genui-lab/fixtures";
import { ToolUiRepresentationSchema, type UiNode } from "@genui-lab/ui-contract";
import { expect, it } from "vitest";
import { record, recoverStream, replay } from "./replay";
import { checkRepresentation } from "./semantics";

const options = { fixture: TELEMETRY_DEMO_001, generatedAt: CANONICAL_GENERATED_AT };
const task = {
  experimentId: CANONICAL_EXPERIMENT_ID,
  task: CANONICAL_TASK,
  vehicleId: TELEMETRY_DEMO_001.vehicleId,
};

it("checks canonical facts and replays every registered adapter across corrupt records", async () => {
  const rows: string[] = [];
  for (const adapter of getAvailableAdapters()) {
    const run = await runExperiment({ ...task, renderMode: adapter.id }, options);
    expect(run.status, adapter.id).toBe("completed");
    const analysis = run.domainResult;
    if (!analysis) throw new Error(`Missing analysis for ${adapter.id}`);
    expect(analysis).toMatchObject({
      vehicleId: "DEMO-001",
      status: "critical",
      anomalies: [
        {
          start: "2026-03-15T10:10:00.000Z",
          end: "2026-03-15T10:20:00.000Z",
          severity: "critical",
          peakValue: 59.1,
        },
      ],
      metrics: [
        { id: "metric:battery-temp-max", value: 59.1 },
        { id: "metric:battery-temp-min", value: 31.2 },
        { id: "metric:battery-temp-mean", value: 44.9 },
        { id: "metric:ambient-temp-mean", value: 18.6 },
        { id: "metric:soc-end", value: 66.4 },
      ],
      sources: [{ id: "source:telemetry-demo-001" }],
    });
    expect(analysis.title).toContain(analysis.vehicleId);
    checkRepresentation(adapter.id, run.representation?.payload, analysis);
    rows.push(record(run));
    console.info(
      adapter.id,
      run.representation?.byteLength,
      "bytes",
      run.metrics.representationMs,
      "ms",
    );
  }
  expect(rows).toHaveLength(6);
  const first = rows[0];
  if (!first) throw new Error("No records");
  const bad = JSON.parse(first);
  bad.analysis.status = "normal";
  const recovered = await recoverStream([first.slice(0, 40), JSON.stringify(bad), ...rows]);
  expect(recovered.rejected.map((r) => r.line)).toEqual([1, 2]);
  expect(recovered.accepted).toHaveLength(rows.length);
  await expect(replay(JSON.stringify({ ...bad, version: 2 }))).rejects.toThrow("Unknown recording");
  if (process.env.GENUI_RECORD)
    writeFileSync(process.env.GENUI_RECORD, `${rows.join("\n")}\n`, { flag: "wx" });
  if (process.env.GENUI_REPLAY) {
    const input = readFileSync(process.env.GENUI_REPLAY, "utf8").trim().split(/\r?\n/);
    const result = await recoverStream(input);
    expect(result.rejected).toEqual([]);
    expect(result.accepted.length).toBeGreaterThan(0);
  }
});

for (const adapter of getAvailableAdapters()) {
  it(`rejects incorrect ${adapter.id} evidence even with a correct summary`, async () => {
    const analysis = analyzeTelemetry(options.fixture, { generatedAt: options.generatedAt });
    const changes: Record<string, Partial<TelemetryAnalysis>> = {
      status: { status: "normal" },
      severity: { anomalies: analysis.anomalies.map((a) => ({ ...a, severity: "warning" })) },
      interval: { anomalies: analysis.anomalies.map((a) => ({ ...a, start: a.end })) },
      missingMetric: {
        metrics: analysis.metrics.filter((m) => m.id !== "metric:battery-temp-min"),
      },
      wrongPeak: {
        metrics: analysis.metrics.map((m) =>
          m.id === "metric:battery-temp-max" ? { ...m, value: 50 } : m,
        ),
      },
    };
    for (const [name, change] of Object.entries(changes)) {
      const payload = await adapter.createRepresentation({ ...analysis, ...change });
      expect(() => checkRepresentation(adapter.id, payload, analysis), name).toThrow();
    }
  });
}

it("rejects contradictory event data and recovers at a valid run with a different ID", async () => {
  const run = await runExperiment(
    { ...task, renderMode: "markdown" },
    { ...options, createRunId: () => "recorded-run" },
  );
  const changes = [
    ["RUN_STARTED", { renderMode: "a2ui" }],
    ["DOMAIN_ANALYSIS_FINISHED", { status: "normal" }],
    ["REPRESENTATION_STARTED", { mode: "a2ui" }],
    ["REPRESENTATION_FINISHED", { byteLength: 0 }],
  ] as const;
  const corrupt = changes.map(([type, data]) => {
    const events = run.events.map((event) =>
      event.type === type ? { ...event, data: { ...event.data, ...data } } : event,
    );
    return record({ ...run, events });
  });
  const result = await recoverStream([...corrupt, record(run)]);
  expect(result.rejected).toEqual(
    corrupt.map((_, i) => ({ line: i + 1, reason: "Lifecycle drift" })),
  );
  expect(result.accepted).toHaveLength(1);
});

for (const strategy of ["rules", "classifier"] as const) {
  it(`measures ${strategy} routing against labeled holdouts`, () => {
    const results = routingScenarios.map(([intent, expected]) => {
      const decision = routeIntent(strategy, intent, "markdown");
      return {
        intent,
        expected,
        ...decision,
        correct: decision.selected === expected && !decision.fallback,
      };
    });
    const wrong = results.filter((item) => !item.correct);
    console.info(strategy, results.length - wrong.length, "/", results.length, "correct", wrong);
    expect(wrong).toEqual([]);
  });
}

it("checks a shrinking allowlist against the same real Tool UI payload", async () => {
  const result = await runExperiment({ ...task, renderMode: "tool-ui" }, options);
  const tree = ToolUiRepresentationSchema.parse(result.representation?.payload);
  const kinds = new Set<string>();
  function visit(node: UiNode) {
    kinds.add(node.kind);
    if ("children" in node) node.children.forEach(visit);
  }
  visit(tree.root);
  const catalog = [
    "Stack",
    "Heading",
    "Text",
    "Status",
    "Grid",
    "Metric",
    "Alert",
    "TimeSeriesChart",
    "SourceList",
    "Timeline",
    "DataTable",
  ];
  const experiment = [4, 7, 9, 11].map((size) => ({
    size,
    missing: [...kinds].filter((kind) => !catalog.slice(0, size).includes(kind)),
  }));
  console.info("Tool UI catalog coverage", experiment);
  expect(experiment.map((e) => e.missing.length === 0)).toEqual([false, false, true, true]);
});
