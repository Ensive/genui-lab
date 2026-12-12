import { describe, expect, it } from "vitest";
import { telemetryChartData } from "./telemetryChartData";

const start = "2026-03-15T10:10:00Z";
const middle = "2026-03-15T10:11:00.000Z";
const end = "2026-03-15T10:12:00Z";
const series = [
  {
    id: "chart:battery-temperature",
    label: "Battery",
    unit: "°C",
    points: [
      { timestamp: start, value: 54 },
      { timestamp: end, value: 57 },
    ],
  },
  {
    id: "chart:ambient-temperature",
    label: "Ambient",
    unit: "°C",
    points: [{ timestamp: middle, value: 19 }],
  },
];

describe("Tool UI chart", () => {
  it("matches the highlight to chart timestamps and shows isolated samples across gaps", () => {
    const chart = telemetryChartData({ series, highlight: { start, end, label: "Deviation" } });
    expect(chart.rows).toEqual([
      { timestamp: "2026-03-15T10:10:00.000Z", battery: 54, ambient: null },
      { timestamp: middle, battery: null, ambient: 19 },
      { timestamp: "2026-03-15T10:12:00.000Z", battery: 57, ambient: null },
    ]);
    expect(chart.highlight).toEqual({
      start: chart.rows[0]?.timestamp,
      end: chart.rows[2]?.timestamp,
    });
    expect(chart.showPoints).toBe(true);
  });

  it("shows both readings when the deviation spans a single observation", () => {
    const instant = "2026-03-15T10:10:00.000Z";
    const chart = telemetryChartData({
      series: series.map((signal) => ({
        ...signal,
        points: signal.points.slice(0, 1).map((point) => ({ ...point, timestamp: instant })),
      })),
      highlight: { start, end: instant, label: "Deviation" },
    });
    expect(chart.rows).toEqual([{ timestamp: instant, battery: 54, ambient: 19 }]);
    expect(chart.highlight).toEqual({ start: instant, end: instant });
    expect(chart.showPoints).toBe(true);
  });
});
