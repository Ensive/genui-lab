import { ExperimentRecorder } from "@genui-lab/observability";
import { RENDER_MODES, type RenderMode } from "./modes.js";

export type Strategy = "manual" | "rules" | "classifier";
export interface RouteDecision {
  strategy: Strategy;
  requested: RenderMode;
  selected: RenderMode;
  reason: string;
  elapsedMs: number;
  confidence: number | null;
  fallback: boolean;
}

// Tiny labeled corpus for a bounded, reproducible multinomial naïve Bayes model.
// Evaluation prompts are deliberately kept outside the training set.
const examples = [
  ["markdown", "brief prose summary summarize explain text findings narrative report"],
  ["markdown", "short written account describe summarize in words plain language"],
  ["tool-ui", "chart graph trend battery plot temperature compare curves over time"],
  ["tool-ui", "dashboard metrics chart ambient lines visualize compare readings"],
  ["json-render", "catalog json tree component generated structure layout"],
  ["json-render", "inspect nested component spec json render catalog"],
  ["a2ui", "surface messages a2ui updates declarative protocol patch"],
  ["a2ui", "a2ui protocol sequence surface components update"],
  ["openui", "compact language openui stream streaming expression"],
  ["openui", "openui lang compact syntax streaming expressions"],
  ["mcp-app", "interactive explore sandbox explorer mcp application"],
  ["mcp-app", "filter samples interact sandbox app mcp workspace"],
] as const satisfies readonly (readonly [RenderMode, string])[];
const rules: [RenderMode, RegExp][] = [
  ["markdown", /\b(summary|summarize|brief|prose|words|text|report|explain)\b/i],
  ["tool-ui", /\b(dashboard|compare|visualize|chart|plot|graph|trend|curves|metrics)\b/i],
  ["json-render", /\b(json|catalog|tree)\b/i],
  ["a2ui", /\b(a2ui|surface|patch)\b/i],
  ["openui", /\b(openui|compact|syntax|streaming)\b/i],
  ["mcp-app", /\b(mcp|workspace|explore|explorer|interactive|filter|sandbox)\b/i],
];
const tokens = (value: string) => value.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const vocabulary = new Set<string>();
const classes = new Map<RenderMode, { counts: Map<string, number>; total: number }>();
for (const [mode, example] of examples) {
  const group = classes.get(mode) ?? { counts: new Map<string, number>(), total: 0 };
  for (const word of tokens(example)) {
    vocabulary.add(word);
    group.counts.set(word, (group.counts.get(word) ?? 0) + 1);
    group.total++;
  }
  classes.set(mode, group);
}

function classify(intent: string) {
  const words = tokens(intent).filter((word) => vocabulary.has(word));
  if (!words.length) return null;
  const scores = Array.from(classes, ([mode, group]) => ({
    mode,
    log: words.reduce(
      (sum, w) =>
        sum + Math.log(((group.counts.get(w) ?? 0) + 1) / (group.total + vocabulary.size)),
      0,
    ),
  })).sort((a, b) => b.log - a.log);
  const first = scores[0];
  if (!first || first.log - (scores[1]?.log ?? -Infinity) < 0.25) return null;
  return {
    mode: first.mode,
    confidence: 1 / scores.reduce((sum, s) => sum + Math.exp(s.log - first.log), 0),
  };
}

export function routeIntent(
  strategy: Strategy,
  intent: string,
  manual: RenderMode,
  available: readonly RenderMode[] = RENDER_MODES.filter((m) => m.status === "available").map(
    (m) => m.id,
  ),
): RouteDecision {
  const clock = new ExperimentRecorder();
  if (!available.length) throw new Error("No renderers available");
  const prompt = intent.slice(0, 240);
  const prediction = strategy === "classifier" ? classify(prompt) : null;
  const requested =
    strategy === "manual" ? manual : strategy === "rules" ? matchRule(prompt) : prediction?.mode;
  const fallback = !requested || !available.includes(requested);
  const selected =
    (!fallback && requested) || (available.includes("markdown") ? "markdown" : available[0]);
  if (!selected) throw new Error("No fallback renderer");
  return {
    strategy,
    requested: requested ?? "markdown",
    selected,
    fallback,
    reason: !requested
      ? "Ambiguous or unknown intent. Using the default view."
      : fallback
        ? "Requested mode unavailable. Using the default view."
        : strategy === "manual"
          ? "Selected by the user."
          : strategy === "rules"
            ? "One matching rule."
            : "Highest likelihood from the local text classifier.",
    confidence: prediction?.confidence ?? null,
    elapsedMs: clock.elapsedMs(),
  };
}

function matchRule(intent: string) {
  const matches = rules.filter(([, test]) => test.test(intent));
  return matches.length === 1 ? matches[0]?.[0] : undefined;
}
