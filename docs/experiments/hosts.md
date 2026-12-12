# What changes when a result moves to another host?

Use Manual routing, the fixture agent and Telemetry 001. Compare the same run inputs and the same severity and interval. The browser suite in [embeds.spec.ts](../../apps/web/e2e/embeds.spec.ts) exercises both boundaries.

## Lab shell and assistant-ui

Select Tool UI, run, note the peak and inspect Representation. Toggle Embed assistant-ui and rerun. In [AssistantEmbed](../../apps/web/src/components/renderers/AssistantEmbed.tsx), the external store converts one tool tree into a read-only thread message. Stable call and message identifiers come from the root ID. The registered `showTelemetry` tool validates the result and delegates to the same Tool UI renderer. There is no composer. Select Protocol to inspect AG-UI independently.

| Consideration | Native lab | Embedded thread |
| --- | --- | --- |
| Who owns the result? | The experiment runner supplies the validated tree directly | The runner still owns it. A message part adds a second validation boundary |
| What does the operator gain? | Direct side-by-side access to a task, renderer and inspector | A standard thread, message and tool-call lifecycle that can grow into conversation history |
| What is the cost? | The lab implements its own state transitions | An additional lazy runtime, context providers, conversion to message parts and lifecycle coordination |
| When to choose it | Repeated measurements across renderers | Tasks where previous tool calls provide needed context |

A present-generated tree could travel as a second typed tool result. Compare direct mounting first to avoid changing representation and host simultaneously. Spec Mode would move more of the view contract into the host. A dedicated AG-UI runtime could handle streaming in a thread, but would need to retain raw events and have exactly one resume owner. Neither is exercised by this embed. Revisit when a second task actually needs conversation continuity. See [assistant-ui](https://www.assistant-ui.com/docs).

## Native catalog and MCP App

Select MCP App. The embedded table starts at the 11 anomaly samples. Clear the filter to recover the surrounding samples. Switch to Tool UI and inspect the same peak on the chart. The explorer owns filter state and resets on unmount. The native catalog gives the lab fine-grained component visibility. The sandbox permits richer internal behavior with a coarser observable boundary. The outer React commit does not establish that the explorer is ready.

[The packaged resource](../../apps/web/src/mcp/resource.ts) binds the `explore_telemetry` tool to `ui://genui-lab/telemetry.html` with the MCP App media type. The lab acts as a local host for this one [MCP Apps](https://github.com/modelcontextprotocol/ext-apps) resource. There is no remote discovery, server registration or third-party resource loader.

1. The host validates the analysis and creates a blob URL for the bundled HTML. A sandboxed iframe has only `allow-scripts`. Its opaque origin has no parent DOM access. The resource CSP permits the reviewed script by SHA-256 and blocks network requests and nested frames.
2. The bridge checks source window, opaque origin, JSON-RPC version, app identity, protocol version and handshake order. The frame checks the parent window. An opaque target requires a wildcard target origin. Only the dedicated window receives synthetic tool input, result and theme notifications.
3. No command, navigation, storage or arbitrary tool capability is granted through the bridge. The host ignores other methods, times out initialization, removes listeners and revokes the blob URL on unmount. Only the complete measured analysis travels as structured content.
4. Review the script whenever it changes. Update its CSP and the digest file together. The Node build embeds the digest in its HTML response policy. The packaging test checks both policies against the script bytes. Caddy retains a fallback for older releases. A new external resource origin would require a separate threat model and origin design.

Open **Representation → Host messages** after the explorer connects. The inspector records the resource descriptor, sandbox permissions and the five messages from initialization through delivery of the tool result. It excludes later theme changes. A new experiment clears the transcript. Representation bytes still measure the adapter payload.

Inspect the payload and semantic evidence before interpreting timing. Cross-host visual similarity alone cannot prove equivalent isolation or interaction semantics.
