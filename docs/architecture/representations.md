# Representation modes & adapters

## Intent

Compare how the **same** `TelemetryAnalysis` is presented through different UI architectures without forcing those architectures into one fake universal AST.

## Adapter contract

```ts
interface RepresentationAdapter<TRepresentation = unknown> {
  id: RenderMode;
  name: string;
  description: string;
  createRepresentation(
    input: TelemetryAnalysis,
  ): Promise<TRepresentation> | TRepresentation;
}
```

The runner (`runExperiment`) selects an adapter by `renderMode`, records lifecycle events, and returns a `RepresentationEnvelope`:

- `mode` — which render mode produced the payload
- `payload` — native representation (string, contract tree, protocol messages, …)
- `inspectable` — JSON-serializable view for the inspector

Host renderers in `apps/web` remain free to be architecture-specific.

## Comparison

| Mode | Payload | Host |
| --- | --- | --- |
| markdown | Markdown source | Safe text renderer |
| tool-ui | Controlled component tree | Native React or assistant-ui embed |
| json-render | Catalog spec with keyed elements | json-render React |
| a2ui | Validated surface messages | Bounded local adapter |
| openui | Language document | OpenUI renderer |
| mcp-app | Explorer and normalized analysis | Sandboxed frame |

The envelope includes a UTF-8 byte length. Compare adapters using [the evaluation suite](../experiments/evaluation.md). The generated tree study uses json-render. The local routing policy can select any of the six modes without changing the domain analysis.
