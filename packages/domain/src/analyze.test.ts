import { describe, expect, it } from "vitest";
import { analyzeTelemetry, detectBatteryTemperatureAnomalies } from "./analyze.js";
import type { TelemetryFixture } from "./types.js";
import { TelemetryAnalysisSchema } from "./types.js";

const FIXTURE: TelemetryFixture = {
  id: "telemetry-demo-001",
  vehicleId: "DEMO-001",
  description: "Synthetic automotive telemetry for DEMO-001",
  samples: [
    {
      timestamp: "2026-03-15T10:00:00.000Z",
      batteryTemperatureC: 32,
      ambientTemperatureC: 18,
      stateOfChargePct: 72,
      chargingState: "discharging",
      vehicleSpeedKph: 48,
    },
    {
      timestamp: "2026-03-15T10:05:00.000Z",
      batteryTemperatureC: 36,
      ambientTemperatureC: 19,
      stateOfChargePct: 70,
      chargingState: "discharging",
      vehicleSpeedKph: 52,
    },
    {
      timestamp: "2026-03-15T10:10:00.000Z",
      batteryTemperatureC: 56,
      ambientTemperatureC: 20,
      stateOfChargePct: 68,
      chargingState: "discharging",
      vehicleSpeedKph: 55,
    },
    {
      timestamp: "2026-03-15T10:15:00.000Z",
      batteryTemperatureC: 58,
      ambientTemperatureC: 20,
      stateOfChargePct: 66,
      chargingState: "discharging",
      vehicleSpeedKph: 40,
    },
    {
      timestamp: "2026-03-15T10:20:00.000Z",
      batteryTemperatureC: 54,
      ambientTemperatureC: 19,
      stateOfChargePct: 65,
      chargingState: "idle",
      vehicleSpeedKph: 0,
    },
    {
      timestamp: "2026-03-15T10:25:00.000Z",
      batteryTemperatureC: 40,
      ambientTemperatureC: 18,
      stateOfChargePct: 65,
      chargingState: "idle",
      vehicleSpeedKph: 0,
    },
  ],
};

describe("detectBatteryTemperatureAnomalies", () => {
  it.each([
    [18, "warning"],
    [17.9, "critical"],
    [52, "warning"],
    [52.1, "critical"],
  ] as const)("keeps metric and anomaly severity consistent at %s °C", (temperature, severity) => {
    const samples = FIXTURE.samples.map((sample) => ({
      ...sample,
      batteryTemperatureC: temperature,
    }));
    const result = analyzeTelemetry({ ...FIXTURE, samples });
    expect(result.status).toBe(severity);
    expect(result.anomalies[0]?.severity).toBe(severity);
    expect(
      result.metrics.filter((m) => m.id.startsWith("metric:battery-temp-")).map((m) => m.status),
    ).toEqual([severity, severity, severity]);
  });

  it("rejects non-finite readings at the standalone detector boundary", () => {
    const samples = FIXTURE.samples.map((sample) => ({
      ...sample,
      batteryTemperatureC: Number.NaN,
    }));
    expect(() => detectBatteryTemperatureAnomalies(samples)).toThrow("finite temperature");
  });

  it("detects the elevated interval with stable semantic IDs", () => {
    const anomalies = detectBatteryTemperatureAnomalies(FIXTURE.samples);
    expect(anomalies).toHaveLength(1);
    const anomaly = anomalies[0];
    expect(anomaly?.id).toBe("alert:temperature-above-1773569400000");
    expect(anomaly?.peakValue).toBe(58);
    expect(anomaly?.severity).toBe("critical");
    expect(anomaly?.start).toBe("2026-03-15T10:10:00.000Z");
    expect(anomaly?.end).toBe("2026-03-15T10:20:00.000Z");
  });
});

describe("analyzeTelemetry", () => {
  it("produces a schema-valid normalized result with stable IDs", () => {
    const analysis = analyzeTelemetry(FIXTURE, { generatedAt: "2026-03-15T12:00:00.000Z" });
    expect(() => TelemetryAnalysisSchema.parse(analysis)).not.toThrow();
    expect(analysis.id).toBe("analysis:telemetry-demo-001");
    expect(analysis.status).toBe("critical");
    expect(analysis.metrics.map((metric) => metric.id)).toContain("metric:battery-temp-max");
    expect(analysis.series.map((series) => series.id)).toEqual([
      "chart:battery-temperature",
      "chart:ambient-temperature",
    ]);
    expect(analysis.sources[0]?.id).toBe("source:telemetry-demo-001");
  });

  it("is deterministic for the same fixture", () => {
    const a = analyzeTelemetry(FIXTURE, { generatedAt: "2026-03-15T12:00:00.000Z" });
    const b = analyzeTelemetry(FIXTURE, { generatedAt: "2026-03-15T12:00:00.000Z" });
    expect(a).toEqual(b);
  });
});

it("keeps interval identity after inserts and separates opposite excursions", () => {
  const samples = FIXTURE.samples;
  const first = samples[0];
  if (!first) throw new Error("Missing sample");
  const earlier = { ...first, timestamp: "2026-03-15T09:59:00Z", batteryTemperatureC: -20 };
  const revised = detectBatteryTemperatureAnomalies([earlier, ...samples]);
  expect(revised[1]?.id).toBe(detectBatteryTemperatureAnomalies(samples)[0]?.id);
  expect(revised[0]).toMatchObject({
    peakValue: -20,
    severity: "critical",
    description: expect.stringContaining("below"),
  });
  expect(
    detectBatteryTemperatureAnomalies([earlier, { ...first, batteryTemperatureC: 53 }]),
  ).toHaveLength(2);
  expect(() => analyzeTelemetry({ ...FIXTURE, samples: [first, first] })).toThrow(/increasing/);
  expect(() => analyzeTelemetry(FIXTURE, { normalBatteryMinC: 50 })).toThrow(/limits/);
});
