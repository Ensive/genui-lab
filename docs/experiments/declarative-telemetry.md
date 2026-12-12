# Telemetry 001 through three declarative representations

Run the fixture once per mode. Compare the same VIN, severity, time interval, peak, five metrics and source against **Domain result**. Inspect the wire payload in **Representation**, then compare its size and generation time. The three adapters use deterministic local inputs. A model does not choose the anomaly or synthesize readings.

| Mode | Inspected representation | Host behavior | Change and failure boundaries |
| --- | --- | --- | --- |
| json-render | A flat root and keyed elements with props and child references | The [json-render React runtime](https://github.com/vercel-labs/json-render) mounts a registered Stack, Overview, Metric, Alert and Source catalog. | A leaf can be replaced under its semantic key. The adapter rejects duplicate references, disconnected elements, cycles and unregistered types. |
| A2UI | Ordered [v0.9.1 surface messages](https://a2ui.org/specification/v0.9.1-a2ui/) | The local renderer creates a surface, resolves the Column's child IDs and binds its timeline and readings table to a separate data model. | A data change can preserve the layout. The batch must use the same surface, known catalog and fixed binding paths. Partial or reordered batches fail validation. |
| OpenUI | A Report statement followed by named Reading, Interval and Source statements | The [OpenUI Lang React library](https://openui.com/docs/api-reference/react-lang) parses the report and resolves its references. | This restricted grammar allows escaped literal arguments. Unknown calls, extra statements, missing references and truncated programs fail before content is displayed. The framework parser also checks the final program. |

The old **Generated** placeholder is covered by json-render. It already exercises a generated tree with a closed catalog. A second mode with identical behavior would add no independent comparison. The A2UI path implements a bounded read-only subset using the lab's own catalog ID. It has no dependency on a remote catalog server. The renderer accepts only this catalog and one complete create/layout/data sequence. It offers no arbitrary actions, dynamic functions or general-purpose A2UI host.

## Reading the measurements

- Payload bytes count UTF-8 bytes of a raw string or compact JSON payload, including any format-specific wrapper. The inspector's pretty printing, HTTP compression, SDK bundle size and network overhead are excluded. Compare like data when interpreting sizes. The three declarative views show findings and metrics, while Tool UI also embeds sampled series for charting.
- Representation time covers construction, schema checks and byte counting. Host commit time may include lazy loading and SDK work. Browser paint and streaming time to first component are separate quantities. These three fixtures deliver complete batches, so they cannot measure a streaming first component.
- A successful schema check establishes structural validity for the current input. No universal validity rate or model accuracy follows from a single fixture. Invalid payloads produce a visible error, and a fresh run replaces the failed result. No partial data is merged into domain state.

Run `pnpm --filter @genui-lab/experiment-core test` for the valid and malformed cases. Run `pnpm --filter @genui-lab/web exec playwright test e2e/declarative.spec.ts` for the browser checks. Each checks both the rendered evidence and a distinct raw payload signature.
