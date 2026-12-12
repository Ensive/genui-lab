import { EventType } from "@ag-ui/core";
import { EventSchema } from "@ag-ui/core/schemas";
import { analyzeTelemetry } from "@genui-lab/domain";
import { CANONICAL_GENERATED_AT, TELEMETRY_DEMO_001 } from "@genui-lab/fixtures";
import { firstValueFrom, toArray } from "rxjs";
import { describe, expect, it } from "vitest";
import {
  INTERRUPT_ID_CLASSIFY,
  sharedStateFromAnalysis,
  TOOL_CALL_ID_CLASSIFY,
} from "./shared-state.js";
import { TelemetryFixtureAgent } from "./telemetry-fixture-agent.js";

async function collectTypes(
  agent: TelemetryFixtureAgent,
  resume?: Array<{
    interruptId: string;
    status: "resolved" | "cancelled";
    payload?: unknown;
  }>,
) {
  const types: string[] = [];
  const events: unknown[] = [];
  await agent.runAgent(
    { resume },
    {
      onEvent: ({ event }) => {
        types.push(event.type);
        events.push(event);
        EventSchema.parse(event);
      },
    },
  );
  return { types, events, agent };
}

describe("TelemetryFixtureAgent", () => {
  it("emits Run A ending in interrupt outcome with schema-valid events", async () => {
    const analysis = analyzeTelemetry(TELEMETRY_DEMO_001, {
      generatedAt: CANONICAL_GENERATED_AT,
    });
    const agent = new TelemetryFixtureAgent({
      fixture: TELEMETRY_DEMO_001,
      generatedAt: CANONICAL_GENERATED_AT,
      analysis,
      threadId: "thread:test-a",
    });

    const { types, events, agent: finished } = await collectTypes(agent);

    expect(types).toEqual([
      EventType.RUN_STARTED,
      EventType.TOOL_CALL_START,
      EventType.TOOL_CALL_ARGS,
      EventType.TOOL_CALL_END,
      EventType.STATE_SNAPSHOT,
      EventType.RUN_FINISHED,
    ]);

    const finishedEvent = events.find(
      (event) =>
        typeof event === "object" &&
        event !== null &&
        "type" in event &&
        event.type === EventType.RUN_FINISHED,
    ) as { outcome?: { type?: string; interrupts?: { id: string }[] } };

    expect(finishedEvent.outcome?.type).toBe("interrupt");
    expect(finishedEvent.outcome?.interrupts?.[0]?.id).toBe(INTERRUPT_ID_CLASSIFY);
    expect(finished.pendingInterrupts[0]?.id).toBe(INTERRUPT_ID_CLASSIFY);
    expect(finished.state).toEqual(sharedStateFromAnalysis(analysis));
  });

  it("resumes with a new run and updates shared state", async () => {
    const analysis = analyzeTelemetry(TELEMETRY_DEMO_001, {
      generatedAt: CANONICAL_GENERATED_AT,
    });
    const agent = new TelemetryFixtureAgent({
      fixture: TELEMETRY_DEMO_001,
      generatedAt: CANONICAL_GENERATED_AT,
      analysis,
      threadId: "thread:test-b",
    });

    await collectTypes(agent);
    const { types, agent: finished } = await collectTypes(agent, [
      {
        interruptId: INTERRUPT_ID_CLASSIFY,
        status: "resolved",
        payload: { approved: true },
      },
    ]);

    expect(types[0]).toBe(EventType.RUN_STARTED);
    expect(types).toContain(EventType.TOOL_CALL_RESULT);
    expect(types).toContain(EventType.STATE_DELTA);
    expect(types.at(-1)).toBe(EventType.RUN_FINISHED);
    expect(finished.pendingInterrupts).toHaveLength(0);
    expect(finished.state).toMatchObject({
      analysisId: analysis.id,
      classificationApproved: true,
      status: analysis.status,
    });
    expect(TOOL_CALL_ID_CLASSIFY).toContain("classify");
  });
});

describe("classification decisions", () => {
  it("binds a decision to the originating thread and a new run", async () => {
    const agent = new TelemetryFixtureAgent({ fixture: TELEMETRY_DEMO_001 });
    const first = await collectTypes(agent);
    const start = EventSchema.parse(first.events[0]);
    if (start.type !== EventType.RUN_STARTED || !start.input) throw new Error("Missing start");
    const resume = [
      {
        interruptId: INTERRUPT_ID_CLASSIFY,
        status: "resolved" as const,
        payload: { approved: true },
      },
    ];
    for (const change of [
      { threadId: "foreign", runId: "r2" },
      { runId: start.runId },
      { parentRunId: "unrelated", runId: "r2" },
    ]) {
      const events = await firstValueFrom(
        agent.run({ ...start.input, ...change, resume }).pipe(toArray()),
      );
      expect(events.map((e) => e.type)).toEqual(["RUN_STARTED", "RUN_ERROR"]);
    }
    const replacement = agent.run({ ...start.input, runId: "replacement" });
    expect((await firstValueFrom(replacement.pipe(toArray()))).at(-1)?.type).toBe("RUN_ERROR");
    // Reading only RUN_STARTED does not dispatch the tool result.
    await firstValueFrom(agent.run({ ...start.input, runId: "abandoned", resume }));
    // Creating unobserved streams must not change an outstanding decision.
    agent.run({ ...start.input, runId: "unobserved" });
    agent.run({ ...start.input, runId: "unused", resume });
    const valid = await collectTypes(agent, resume);
    expect(valid.events[0]).toMatchObject({ parentRunId: start.runId, threadId: start.threadId });
    expect(valid.types.at(-1)).toBe("RUN_FINISHED");
    expect(agent.state).toMatchObject({ classificationApproved: true });
  });
  it("preserves the measured severity when an operator rejects classification", async () => {
    const agent = new TelemetryFixtureAgent({ fixture: TELEMETRY_DEMO_001 });
    await collectTypes(agent);
    await collectTypes(agent, [
      { interruptId: INTERRUPT_ID_CLASSIFY, status: "resolved", payload: { approved: false } },
    ]);
    expect(agent.state).toMatchObject({ classificationApproved: false, status: "critical" });
    expect(agent.getAnalysis().status).toBe("critical");
  });

  it.each(["false", 1, null, {}, undefined])(
    "rejects malformed approval %j without a decision",
    async (approved) => {
      const agent = new TelemetryFixtureAgent({ fixture: TELEMETRY_DEMO_001 });
      await collectTypes(agent);
      const { types } = await collectTypes(agent, [
        { interruptId: INTERRUPT_ID_CLASSIFY, status: "resolved", payload: { approved } },
      ]);
      expect(types).toEqual(["RUN_STARTED", "RUN_ERROR"]);
      expect(agent.state).toEqual(sharedStateFromAnalysis(agent.getAnalysis()));
    },
  );
});
