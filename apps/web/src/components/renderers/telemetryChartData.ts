import type { UiNode } from "@genui-lab/ui-contract";

export type ChartNode = Extract<UiNode, { kind: "TimeSeriesChart" }>;

function timestampKey(timestamp: string) {
  return new Date(timestamp).toISOString();
}

export function telemetryChartData(node: Pick<ChartNode, "series" | "highlight">) {
  const battery = node.series.find((series) => series.id === "chart:battery-temperature");
  const ambient = node.series.find((series) => series.id === "chart:ambient-temperature");
  const byTime = new Map<
    string,
    { timestamp: string; battery: number | null; ambient: number | null }
  >();
  for (const [signal, series] of [
    ["battery", battery],
    ["ambient", ambient],
  ] as const) {
    for (const point of series?.points ?? []) {
      const timestamp = timestampKey(point.timestamp);
      const row = byTime.get(timestamp) ?? { timestamp, battery: null, ambient: null };
      row[signal] = point.value;
      byTime.set(timestamp, row);
    }
  }
  const rows = Array.from(byTime.values()).sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const highlight = node.highlight && {
    start: timestampKey(node.highlight.start),
    end: timestampKey(node.highlight.end),
  };
  // An isolated sample between gaps has no line segment of its own.
  const showPoints =
    rows.length === 1 || rows.some((row) => row.battery === null || row.ambient === null);
  return { rows, highlight, showPoints };
}
