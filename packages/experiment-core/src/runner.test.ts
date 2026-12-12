import { describe, expect, it } from "vitest";
import { runExperiment } from "./runner.js";

const fixture = {
  id: "telemetry-demo-001",
  vehicleId: "DEMO-001",
  description: "Synthetic automotive telemetry for DEMO-001",
  samples: [
    {
      timestamp: "2026-03-15T10:00:00.000Z",
      batteryTemperatureC: 32,
      ambientTemperatureC: 18,
      stateOfChargePct: 72,
      chargingState: "discharging" as const,
      vehicleSpeedKph: 48,
    },
    {
      timestamp: "2026-03-15T10:10:00.000Z",
      batteryTemperatureC: 56,
      ambientTemperatureC: 20,
      stateOfChargePct: 68,
      chargingState: "discharging" as const,
      vehicleSpeedKph: 55,
    },
    {
      timestamp: "2026-03-15T10:20:00.000Z",
      batteryTemperatureC: 54,
      ambientTemperatureC: 19,
      stateOfChargePct: 65,
      chargingState: "idle" as const,
      vehicleSpeedKph: 0,
    },
    {
      timestamp: "2026-03-15T10:25:00.000Z",
      batteryTemperatureC: 40,
      ambientTemperatureC: 18,
      stateOfChargePct: 65,
      chargingState: "idle" as const,
      vehicleSpeedKph: 0,
    },
  ],
};

describe("runExperiment", () => {
  it("rejects a request for a different vehicle before analyzing the fixture", async () => {
    const run = await runExperiment(
      {
        experimentId: "telemetry-001",
        task: "Analyze DEMO-002",
        vehicleId: "DEMO-002",
        renderMode: "markdown",
      },
      { fixture },
    );
    expect(run.status).toBe("error");
    expect(run.error).toMatch(/vehicle/i);
    expect(run.events.map((event) => event.type)).toEqual(["RUN_STARTED", "ERROR"]);
    expect(run.domainResult).toBeUndefined();
    expect(run.representation).toBeUndefined();
  });

  it("records the full lifecycle for markdown mode", async () => {
    const run = await runExperiment(
      {
        experimentId: "telemetry-001",
        task: "Analyze vehicle telemetry for VIN DEMO-001",
        renderMode: "markdown",
      },
      {
        fixture,
        generatedAt: "2026-03-15T12:00:00.000Z",
        createRunId: () => "run:test-001",
      },
    );

    expect(run.status).toBe("completed");
    expect(run.id).toBe("run:test-001");
    expect(run.domainResult?.id).toBe("analysis:telemetry-demo-001");
    expect(typeof run.representation?.payload).toBe("string");
    expect(run.events.map((event) => event.type)).toEqual([
      "RUN_STARTED",
      "DOMAIN_ANALYSIS_STARTED",
      "DOMAIN_ANALYSIS_FINISHED",
      "REPRESENTATION_STARTED",
      "REPRESENTATION_FINISHED",
      "RUN_COMPLETED",
    ]);
    expect(run.metrics.domainAnalysisMs).toBeTypeOf("number");
    expect(run.metrics.representationMs).toBeTypeOf("number");
    expect(run.metrics.ttftMs).toBeNull();
  });

  it.each(["json-render", "a2ui", "openui", "mcp-app"] as const)(
    "preserves the authoritative result and reports serialized bytes for %s",
    async (renderMode) => {
      const run = await runExperiment(
        { experimentId: "telemetry-001", task: "Analyze DEMO-001", renderMode },
        { fixture },
      );
      expect(run.status).toBe("completed");
      expect(run.domainResult?.anomalies[0]?.peakValue).toBe(56);
      const representation = run.representation;
      expect(representation?.payload).toMatchObject({ kind: renderMode });
      expect(representation?.inspectable).toEqual(representation?.payload);
      const encoded = JSON.stringify(representation?.payload);
      expect(encoded).toContain("10:10:00");
      expect(encoded).toContain("10:20:00");
      expect(encoded).toContain("source:telemetry-demo-001");
      expect(representation?.byteLength).toEqual(new TextEncoder().encode(encoded).byteLength);
    },
  );
});
