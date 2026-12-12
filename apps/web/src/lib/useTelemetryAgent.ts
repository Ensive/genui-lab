import { type BaseEvent, EventType, type Interrupt } from "@ag-ui/core";
import { EventSchema } from "@ag-ui/core/schemas";
import {
  HttpAgent,
  TelemetryFixtureAgent,
  TelemetrySharedStateSchema,
} from "@genui-lab/ag-ui-adapter";
import type { TelemetryAnalysis } from "@genui-lab/domain";
import { TELEMETRY_DEMO_001 } from "@genui-lab/fixtures";
import { useEffect, useRef, useState } from "react";

type ProtocolEntry = { id: string; event: BaseEvent };

type Agent = TelemetryFixtureAgent | HttpAgent;
type Source = "fixture" | "live";
type Usage = {
  inputTokens: number | null;
  outputTokens: number | null;
  cost: number | null;
  ttftMs: number | null;
};
const emptyUsage: Usage = { inputTokens: null, outputTokens: null, cost: null, ttftMs: null };

function value(input: unknown) {
  return typeof input === "number" && Number.isFinite(input) && input >= 0 ? input : null;
}

export function useTelemetryAgent() {
  const [source, selectSource] = useState<Source>("fixture");
  const [model, setModel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [protocolEvents, setProtocolEvents] = useState<ProtocolEntry[]>([]);
  const [sharedState, setSharedState] = useState<unknown>(null);
  const [pendingInterrupt, setPending] = useState<Interrupt | null>(null);
  const [usage, setUsage] = useState<Usage>(emptyUsage);
  const current = useRef<Agent | null>(null);
  const received = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/config", { signal: controller.signal, cache: "no-store" })
      .then(async (response) =>
        response.ok && response.headers.get("content-type")?.includes("application/json")
          ? response.json()
          : null,
      )
      .then((config) => {
        if (
          !controller.signal.aborted &&
          config?.liveAvailable === true &&
          typeof config.model === "string"
        )
          setModel(config.model);
      })
      .catch(() => {
        /* Static Vite and offline runs always retain fixture mode. */
      });
    return () => {
      controller.abort();
      current.current?.abortRun();
      current.current = null;
    };
  }, []);

  function cancel() {
    current.current?.abortRun();
    current.current = null;
    setBusy(false);
    setPending(null);
    setError("Live summary cancelled. The deterministic result remains available.");
  }

  function reset() {
    current.current?.abortRun();
    current.current = null;
    setBusy(false);
    setError(null);
    setPending(null);
    setText("");
    setSharedState(null);
    setProtocolEvents([]);
    setUsage(emptyUsage);
  }

  async function execute(agent: Agent, resume?: { id: string; approved: boolean }) {
    setBusy(true);
    setError(null);
    let completed = false;
    try {
      await agent.runAgent(
        resume
          ? {
              resume: [
                {
                  interruptId: resume.id,
                  status: "resolved",
                  payload: { approved: resume.approved },
                },
              ],
            }
          : {},
        {
          onEvent: ({ event }) => {
            if (current.current !== agent) return;
            const parsed = EventSchema.parse(event);
            received.current += 1;
            const entry = { id: `protocol:${received.current}`, event: parsed };
            setProtocolEvents((events) => [...events, entry]);
            if (parsed.type === EventType.TEXT_MESSAGE_CONTENT)
              setText((previous) => previous + parsed.delta);
            if (parsed.type === EventType.STATE_SNAPSHOT)
              setSharedState(TelemetrySharedStateSchema.parse(parsed.snapshot));
            if (parsed.type === EventType.RUN_FINISHED) completed = true;
            const measurements =
              parsed.type === EventType.RUN_FINISHED
                ? parsed.result
                : parsed.metadata?.["genui-lab"];
            if (agent instanceof HttpAgent && measurements) {
              setUsage({
                ttftMs: value(measurements.ttftMs),
                inputTokens: value(measurements.inputTokens),
                outputTokens: value(measurements.outputTokens),
                cost: value(measurements.cost),
              });
            }
          },
        },
      );
      if (current.current !== agent) return;
      if (!completed) throw new Error("Missing end of stream");
      setPending(agent.pendingInterrupts[0] ?? null);
    } catch {
      if (current.current === agent) {
        setError(
          agent instanceof HttpAgent
            ? "Live summary unavailable or incomplete. Retry in a minute or switch to fixture."
            : "Agent run failed. Run the experiment again.",
        );
      }
    } finally {
      if (current.current === agent) setBusy(false);
    }
  }

  async function run(analysis: TelemetryAnalysis) {
    reset();
    const agent =
      source === "live"
        ? new HttpAgent({ url: "/api/agent" })
        : new TelemetryFixtureAgent({ fixture: TELEMETRY_DEMO_001, analysis });
    current.current = agent;
    await execute(agent);
  }

  async function resolveInterrupt(approved: boolean) {
    const agent = current.current;
    if (!busy && agent instanceof TelemetryFixtureAgent && pendingInterrupt) {
      await execute(agent, { id: pendingInterrupt.id, approved });
    }
  }

  function setSource(next: Source) {
    if (busy || (next === "live" && !model)) return;
    reset();
    selectSource(next);
  }
  return {
    source,
    setSource,
    liveAvailable: !!model,
    model,
    busy,
    error,
    text,
    protocolEvents,
    sharedState,
    pendingInterrupt,
    usage,
    run,
    resolveInterrupt,
    cancel,
    reset,
  };
}
