# Telemetry 001 release scope

[Try the lab](https://genui.ensive.dev) · [Evaluation commands](evaluation.md) · [Host and rollback](../operations.md) · [Milestones](../design/roadmap.md)

The [founding audit](../design/founding-prompt-audit.md) records the pre-release M2 baseline. Its findings remain reproducible against that revision. This page separates the issue acceptance from the wider research agenda.

| Issue | Reproduce | Limit of the result |
| --- | --- | --- |
| [#9](https://github.com/Ensive/genui-lab/issues/9) | Use the canonical Ensive repository and the public subdomain | Ownership stays at Ensive |
| [#10](https://github.com/Ensive/genui-lab/issues/10) | Compare fixture approval with a [live fixed-task stream](../design/m2.1-live-agent.md) in Protocol | Only commentary comes from inference. Provider values may be absent and generated claims need checking |
| [#11](https://github.com/Ensive/genui-lab/issues/11) | Compare [json-render, A2UI and OpenUI](declarative-telemetry.md) and their native payloads | The fixture creates complete documents. Streaming component latency has no comparable start event |
| [#12](https://github.com/Ensive/genui-lab/issues/12) | Choose Tool UI and toggle the [assistant-ui embed](hosts.md) between runs | Tests the thread and tool result boundary. A second state owner, Spec Mode and a replacement AG-UI runtime would confound this comparison |
| [#13](https://github.com/Ensive/genui-lab/issues/13) | Filter the [MCP App](hosts.md) to the anomaly, then compare the native Tool UI | One local resource and restricted message bridge. Third-party app loading and a remote MCP marketplace are outside scope |
| [#14](https://github.com/Ensive/genui-lab/issues/14) | Run rules and a trained, bounded classifier on labeled presentation requests | The dataset is too small to justify calibrated probabilities or compare large remote routers. Dedicated form, timeline and table routing needs distinct tasks first |
| [#15](https://github.com/Ensive/genui-lab/issues/15) | Run deterministic evaluations, replay and Playwright. Trigger the manual workflow for a live check | Regression evidence only. Screen-reader certification, model rankings and a general prompt injection benchmark require broader evaluation |

## Audit follow-through

- **FP-G01–03**. Approval payloads are constrained, operator disposition is distinct from measured severity, interval identity follows onset and direction, and the domain checks inputs. The chart aligns timestamps, represents gaps and describes deviations in either direction. A contract kind still requires explicit renderer support.
- **FP-G04–05**. Native radios, inspector keyboard navigation, scrollable panels, browser checks, axe and source-only test discovery supplement the canonical analysis assertions. See the [manual checklist](evaluation.md#accessibility-review).
- **FP-G06**. UTF-8 bytes and the host commit interval are distinct from runner completion. Malformed records fail validation with recovery at the next line. Inner frame readiness, paint, time to first useful component, interaction readiness and task completion need explicit UX markers and stay unmeasured.
- **FP-G07** remains a separate experiment. Replay v1 captures complete runs. Define a deterministic ordered update, deletion and reinsertion with logged focus, selection and draft retention before making any incremental stability claim.
- **FP-G08**. The table records the deliberate limits of each comparison. The inference endpoint rejects user-supplied messages and tools. Adding free-form model input would require new adversarial tests. Use the same synthetic experiment and a separate model profile for future model comparisons.
- **FP-G09–10**. The [entry guide](../../AGENTS.md) links current commands and historical decisions. The inspector scrolls within a bounded panel and system fonts remove the external typography request.
