import type { TelemetryAnalysis } from "@genui-lab/domain";
import { z } from "zod";

const id = z.string().min(1);
const text = z.string().min(1);
const status = z.enum(["normal", "warning", "critical"]);
const metric = z.tuple([id, text, z.number(), text]);
const interval = z.tuple([
  id,
  z.string().datetime(),
  z.string().datetime(),
  text,
  z.enum(["warning", "critical"]),
]);
const source = z.tuple([id, text, text]);
const header = z.tuple([text, text, status]);
function args(values: unknown[]) {
  return values.map((value) => JSON.stringify(value)).join(", ");
}

// A closed subset of OpenUI Lang: one report, only literal data and named leaves.
// Validate the entire batch before passing any expression to the permissive SDK.
function validReport(program: string) {
  try {
    const [root, ...lines] = program.split("\n");
    const match = root?.match(/^root = Report\((.*), \[([a-zA-Z0-9_, ]*)\]\)$/);
    if (!match || !header.safeParse(JSON.parse(`[${match[1]}]`)).success) return false;
    const refs = match[2] ? match[2].split(", ") : [];
    if (lines.length !== refs.length || new Set(refs).size !== refs.length) return false;
    const ids = new Set<string>();
    for (const [index, line] of lines.entries()) {
      const row = line.match(/^([a-z][a-zA-Z0-9_]*) = (Reading|Interval|Source)\((.*)\)$/);
      if (!row || row[1] !== refs[index] || row[1] === "root") return false;
      const schema = row[2] === "Reading" ? metric : row[2] === "Interval" ? interval : source;
      const [key] = schema.parse(JSON.parse(`[${row[3]}]`));
      if (ids.has(key)) return false;
      ids.add(key);
    }
    return true;
  } catch {
    return false;
  }
}
export const OpenUiSchema = z.strictObject({
  kind: z.literal("openui"),
  program: z
    .string()
    .max(128_000)
    .refine(validReport, "Invalid or incomplete Telemetry 001 program"),
});

export function toOpenUi({
  title,
  summary,
  status,
  metrics,
  anomalies,
  sources,
}: TelemetryAnalysis) {
  const definitions = new Map<string, string>();
  function add(name: string, key: string, ...values: unknown[]) {
    const ref = `item_${key.replace(/[^a-zA-Z0-9]/g, (ch) => `_${ch.charCodeAt(0).toString(16)}_`)}`;
    if (definitions.has(ref)) throw new Error("Duplicate OpenUI identity");
    definitions.set(ref, `${name}(${args([key, ...values])})`);
  }
  for (const a of anomalies) add("Interval", a.id, a.start, a.end, a.description, a.severity);
  for (const m of metrics) add("Reading", m.id, m.label, m.value, m.unit);
  for (const s of sources) add("Source", s.id, s.label, s.detail);
  const program = [
    "root = Report(" +
      args([title, summary, status]) +
      ", [" +
      [...definitions.keys()].join(", ") +
      "])",
    ...Array.from(definitions, ([ref, body]) => `${ref} = ${body}`),
  ].join("\n");
  return OpenUiSchema.parse({ kind: "openui", program });
}
