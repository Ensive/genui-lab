import {
  AssistantRuntimeProvider,
  MessagePrimitive,
  type ThreadMessageLike,
  ThreadPrimitive,
  type ToolCallMessagePartProps,
  useExternalStoreRuntime,
} from "@assistant-ui/react";
import { type ToolUiRepresentation, ToolUiRepresentationSchema } from "@genui-lab/ui-contract";
import { useMemo } from "react";
import { ToolUiRenderer } from "./ToolUiRenderer";

function telemetryMessage(result: ToolUiRepresentation): ThreadMessageLike {
  return {
    id: "message:" + result.root.id,
    role: "assistant",
    content: [
      {
        type: "tool-call",
        toolName: "showTelemetry",
        toolCallId: "call:" + result.root.id,
        args: {},
        result,
      },
    ],
  };
}

function TelemetryPart({ result }: ToolCallMessagePartProps) {
  const validated = ToolUiRepresentationSchema.safeParse(result);
  if (!validated.success) return <p role="alert">This tool result is invalid.</p>;
  return <ToolUiRenderer representation={validated.data} />;
}

function Message() {
  return (
    <MessagePrimitive.Root>
      <MessagePrimitive.Parts
        components={{ tools: { by_name: { showTelemetry: TelemetryPart } } }}
      />
    </MessagePrimitive.Root>
  );
}

export function AssistantEmbed({ representation }: { representation: ToolUiRepresentation }) {
  const messages = useMemo(() => [representation], [representation]);
  const runtime = useExternalStoreRuntime({
    messages,
    convertMessage: telemetryMessage,
    isRunning: false,
    isDisabled: true,
    onNew: async () => {
      throw new Error("Run the experiment from the lab controls.");
    },
  });
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadPrimitive.Root data-testid="assistant-embed">
        <p className="mb-3 font-mono text-xs text-[var(--color-accent)]">
          assistant-ui · showTelemetry
        </p>
        <ThreadPrimitive.Messages components={{ Message }} />
      </ThreadPrimitive.Root>
    </AssistantRuntimeProvider>
  );
}
