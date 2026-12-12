import { AbstractAgent, type AgentConfig } from "@ag-ui/client";
import { type AgentCapabilities, type BaseEvent, EventType, type ResumeEntry } from "@ag-ui/core";
import { analyzeTelemetry, type TelemetryAnalysis, type TelemetryFixture } from "@genui-lab/domain";
import { defer, of, tap } from "rxjs";
import { z } from "zod";
import {
  CLASSIFY_ANOMALY_TOOL,
  INTERRUPT_ID_CLASSIFY,
  sharedStateFromAnalysis,
  type TelemetrySharedState,
  TelemetrySharedStateSchema,
  TOOL_CALL_ID_CLASSIFY,
} from "./shared-state.js";

export interface TelemetryFixtureAgentConfig extends AgentConfig {
  fixture: TelemetryFixture;
  generatedAt?: string;
  /** Injected analysis for tests; defaults to analyzeTelemetry(fixture). */
  analysis?: TelemetryAnalysis;
}

const ClassificationResponse = z.tuple([
  z.object({
    interruptId: z.literal(INTERRUPT_ID_CLASSIFY),
    status: z.literal("resolved"),
    payload: z.strictObject({ approved: z.boolean() }),
  }),
]);

type RunInput = Parameters<AbstractAgent["run"]>[0];

/**
 * Deterministic in-process AG-UI agent for Telemetry 001.
 * Simulated fixture — not a live LLM. See ADR-0003.
 *
 * Run A (no resume): tool call + STATE_SNAPSHOT + RUN_FINISHED(interrupt).
 * Run B (with resume): TOOL_CALL_RESULT + STATE_DELTA + RUN_FINISHED(success).
 */
export class TelemetryFixtureAgent extends AbstractAgent {
  private readonly analysis: TelemetryAnalysis;
  private pendingRun?: { threadId: string; runId: string };

  constructor(config: TelemetryFixtureAgentConfig) {
    const analysis =
      config.analysis ?? analyzeTelemetry(config.fixture, { generatedAt: config.generatedAt });
    super({
      agentId: config.agentId ?? "agent:telemetry-fixture",
      description:
        config.description ??
        "Simulated AG-UI agent (fixture) for GenUI Lab Telemetry 001. Offline; no API key.",
      threadId: config.threadId ?? "thread:telemetry-001",
      initialMessages: config.initialMessages,
      initialState: config.initialState ?? {},
      debug: config.debug,
    });
    this.analysis = analysis;
  }

  getAnalysis(): TelemetryAnalysis {
    return this.analysis;
  }

  readSharedState(): TelemetrySharedState | null {
    const parsed = TelemetrySharedStateSchema.safeParse(this.state);
    return parsed.success ? parsed.data : null;
  }

  override async getCapabilities(): Promise<AgentCapabilities> {
    return {
      humanInTheLoop: {
        interrupts: true,
      },
    };
  }

  run(input: RunInput): ReturnType<AbstractAgent["run"]> {
    // Only an emitted interrupt can establish a continuation. Creating or abandoning
    // an observable must not consume a decision or replace its originating run.
    return defer(() => {
      const resume = input.resume ?? [];
      if (resume.length > 0) {
        return of(...this.buildResumeRunEvents(input, resume)).pipe(
          tap((event) => {
            if (event.type === EventType.TOOL_CALL_RESULT) this.pendingRun = undefined;
          }),
        );
      }
      if (input.threadId !== this.threadId || this.pendingInterrupts.length > 0)
        return of(...this.invalidRun(input));
      return of(...this.buildInterruptRunEvents(input)).pipe(
        tap((event) => {
          if (event.type === EventType.RUN_FINISHED)
            this.pendingRun = { threadId: input.threadId, runId: input.runId };
        }),
      );
    });
  }

  private invalidRun(input: RunInput): BaseEvent[] {
    return [
      {
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
        protocolVersion: "1.0",
        input,
        timestamp: 1,
      },
      {
        type: EventType.RUN_ERROR,
        message: `Invalid run or classification response for ${INTERRUPT_ID_CLASSIFY}`,
        timestamp: 2,
      },
    ];
  }

  private buildInterruptRunEvents(input: RunInput): BaseEvent[] {
    const snapshot = sharedStateFromAnalysis(this.analysis);
    const toolArgs = JSON.stringify({
      vehicleId: this.analysis.vehicleId,
      analysisId: this.analysis.id,
    });
    const primaryAnomaly = this.analysis.anomalies[0];

    return [
      {
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
        protocolVersion: "1.0",
        input,
        timestamp: 1,
      },
      {
        type: EventType.TOOL_CALL_START,
        toolCallId: TOOL_CALL_ID_CLASSIFY,
        toolCallName: CLASSIFY_ANOMALY_TOOL,
        timestamp: 2,
      },
      {
        type: EventType.TOOL_CALL_ARGS,
        toolCallId: TOOL_CALL_ID_CLASSIFY,
        delta: toolArgs,
        timestamp: 3,
      },
      {
        type: EventType.TOOL_CALL_END,
        toolCallId: TOOL_CALL_ID_CLASSIFY,
        timestamp: 4,
      },
      {
        type: EventType.STATE_SNAPSHOT,
        snapshot,
        timestamp: 5,
      },
      {
        type: EventType.RUN_FINISHED,
        threadId: input.threadId,
        runId: input.runId,
        timestamp: 6,
        outcome: {
          type: "interrupt",
          interrupts: [
            {
              id: INTERRUPT_ID_CLASSIFY,
              reason: "classification_approval",
              message: primaryAnomaly
                ? `Approve classifying ${primaryAnomaly.id} as ${primaryAnomaly.severity} for ${this.analysis.vehicleId}?`
                : `Approve anomaly classification for ${this.analysis.vehicleId}?`,
              toolCallId: TOOL_CALL_ID_CLASSIFY,
              responseSchema: {
                type: "object",
                properties: {
                  approved: { type: "boolean" },
                },
                required: ["approved"],
                additionalProperties: false,
              },
            },
          ],
        },
      },
    ];
  }

  private buildResumeRunEvents(input: RunInput, resume: ResumeEntry[]): BaseEvent[] {
    const response = ClassificationResponse.safeParse(resume);
    if (
      !response.success ||
      !this.pendingRun ||
      input.threadId !== this.pendingRun.threadId ||
      input.threadId !== this.threadId ||
      input.runId === this.pendingRun.runId ||
      (input.parentRunId !== undefined && input.parentRunId !== this.pendingRun.runId) ||
      this.pendingInterrupts.length !== 1 ||
      this.pendingInterrupts[0]?.id !== INTERRUPT_ID_CLASSIFY
    ) {
      return this.invalidRun(input);
    }

    const parentRunId = this.pendingRun.runId;
    const [entry] = response.data;
    const { approved } = entry.payload;

    const base = sharedStateFromAnalysis(this.analysis);
    const nextState: TelemetrySharedState = {
      ...base,
      classificationApproved: approved,
    };

    const resultContent = JSON.stringify({
      tool: CLASSIFY_ANOMALY_TOOL,
      approved,
      interruptId: INTERRUPT_ID_CLASSIFY,
      resumeStatus: entry.status,
    });

    return [
      {
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
        protocolVersion: "1.0",
        parentRunId,
        input,
        timestamp: 1,
      },
      {
        type: EventType.TOOL_CALL_RESULT,
        messageId: "msg:tool-result-classify-001",
        toolCallId: TOOL_CALL_ID_CLASSIFY,
        content: resultContent,
        role: "tool",
        timestamp: 2,
      },
      {
        type: EventType.STATE_DELTA,
        delta: [{ op: "add", path: "/classificationApproved", value: approved }],
        timestamp: 3,
      },
      {
        type: EventType.STATE_SNAPSHOT,
        snapshot: nextState,
        timestamp: 4,
      },
      {
        type: EventType.RUN_FINISHED,
        threadId: input.threadId,
        runId: input.runId,
        timestamp: 5,
        outcome: { type: "success" },
      },
    ];
  }
}
