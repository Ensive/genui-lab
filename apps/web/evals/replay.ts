import { isDeepStrictEqual } from "node:util";
import { TelemetryAnalysisSchema } from "@genui-lab/domain";
import {
  ExperimentRequestSchema,
  type ExperimentRun,
  runExperiment,
} from "@genui-lab/experiment-core";
import {
  CANONICAL_EXPERIMENT_ID,
  CANONICAL_GENERATED_AT,
  CANONICAL_TASK,
  TELEMETRY_DEMO_001,
} from "@genui-lab/fixtures";
import { ExperimentEventSchema } from "@genui-lab/observability";

// Persist the actual wire value, never evaluate it. Re-run only the local canonical task.
export function record(run: ExperimentRun) {
  if (run.status !== "completed" || !run.representation || !run.domainResult)
    throw new Error("Cannot record failed run");
  return JSON.stringify({
    version: 1,
    fixture: TELEMETRY_DEMO_001.id,
    request: run.request,
    analysis: run.domainResult,
    payload: run.representation.payload,
    events: run.events,
  });
}

export async function replay(line: string) {
  if (line.length > 1024 * 1024) throw new Error("Replay too large");
  const saved = JSON.parse(line);
  if (saved?.version !== 1 || saved.fixture !== TELEMETRY_DEMO_001.id)
    throw new Error("Unknown recording");
  const request = ExperimentRequestSchema.strict().parse(saved.request);
  if (
    request.experimentId !== CANONICAL_EXPERIMENT_ID ||
    request.task !== CANONICAL_TASK ||
    (request.vehicleId && request.vehicleId !== TELEMETRY_DEMO_001.vehicleId)
  )
    throw new Error("Unknown task");
  const expected = TelemetryAnalysisSchema.parse(saved.analysis);
  const events = ExperimentEventSchema.array().parse(saved.events);
  const run = await runExperiment(request, {
    fixture: TELEMETRY_DEMO_001,
    generatedAt: CANONICAL_GENERATED_AT,
  });
  const names = events.map((e) => e.type);
  if (
    !isDeepStrictEqual(
      names,
      run.events.map((e) => e.type),
    ) ||
    events.some((e, i) => e.offsetMs < (events[i - 1]?.offsetMs ?? 0))
  )
    throw new Error("Lifecycle drift");
  if (
    !isDeepStrictEqual(expected, run.domainResult) ||
    !isDeepStrictEqual(saved.payload, JSON.parse(JSON.stringify(run.representation?.payload)))
  )
    throw new Error("Semantic or representation drift");
  return run;
}

export async function recoverStream(lines: Iterable<string>) {
  const accepted: ExperimentRun[] = [];
  const rejected: { line: number; reason: string }[] = [];
  let line = 0;
  for (const chunk of lines) {
    line++;
    try {
      accepted.push(await replay(chunk));
    } catch (e) {
      rejected.push({
        line,
        reason:
          e instanceof SyntaxError
            ? "Malformed JSON"
            : e instanceof Error
              ? e.message
              : "Unknown error",
      });
    }
  }
  return { accepted, rejected };
}
