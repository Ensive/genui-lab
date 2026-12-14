# GenUI Lab

**An instrumented laboratory for generative, agentic, and intelligent user interfaces.**

When an AI system understands what someone wants, how should it present the result? What should the person be able to inspect, change or approve?

GenUI Lab is an open-source workbench for answering those questions. It runs the same task through different interface architectures. You can compare what people see with the data, decisions and software events behind each view.

[Open the lab](https://genui.ensive.dev) · [Explore the repository](https://github.com/Ensive/genui-lab)

## 1. The problem

Consider this request from the first experiment.

> Analyze vehicle telemetry for VIN DEMO-001 and show when battery temperature deviated from normal.

A sentence can tell you when the deviation started. A chart can show whether ambient temperature rose at the same time. A table can help you check the reading immediately before the spike. A review control lets you challenge the classification.

Each interface changes the work a person has to do. How quickly can someone find the right interval? Can they check the evidence? What happens to the measured result if they disagree?

## 2. What the project studies

The lab studies the path from user intent to action and back. This diagram shows the broader research space. Individual experiments can use only some of these steps.

```mermaid
flowchart TD
    A[User intent] --> B[Intelligence or agent]
    B --> C[Tools and authoritative state]
    C --> D[Representation selection]
    D --> E[UI generation]
    E --> F[Renderer]
    F --> G[User interaction]
    G --> H[State update or human decision]
    H --> B
    I[Observability and evaluation] -.-> B
    I -.-> C
    I -.-> D
    I -.-> E
    I -.-> F
    I -.-> G
    I -.-> H
```

A user decision can feed the next step. The inspector lets a reviewer trace what changed and which component made the decision.

| Research area | Question |
| --- | --- |
| Generative UI | Can a system compose useful views from a controlled component catalog? |
| Agentic UI | How should a view respond to an agent starting, waiting, resuming or failing? |
| Human–AI interaction | How can people inspect evidence, correct a suggestion and approve a decision? |
| Intelligent interfaces | Can a system choose a suitable view from a short description? |
| Architecture | Which component owns the facts, the presentation and the interaction state? |
| Observability | Can a reviewer reconstruct what happened during a run? |
| Evaluation | How can two implementations be compared fairly? |
| Security | Which capabilities should a generated view or embedded app receive? |
| Developer experience | How much code changes when a renderer or protocol evolves? |

## 3. What makes GenUI Lab different

> GenUI Lab does not ask which framework is “best.” It asks which architectural boundary and UI-generation strategy works best for a given interaction.

The method is a **controlled comparison**. Hold the task, synthetic input and analysis constant. Change the representation and inspect what that changes for the user.

```mermaid
flowchart LR
    A[Canonical user task] --> B[Deterministic analysis]
    B --> C[Authoritative domain result]
    C --> D[Markdown]
    C --> E[Tool UI]
    C --> F[json-render]
    C --> G[A2UI]
    C --> H[OpenUI]
    C --> I[MCP App]
    D --> J[Inspector and evaluation]
    E --> J
    F --> J
    G --> J
    H --> J
    I --> J
```

The six branches are alternative ways to run the task. Each adapter retains its native format. A reviewer can inspect a Markdown string, a component tree or a sequence of messages and check each against the same authoritative result.

## 4. What exists today

[Telemetry 001](https://github.com/Ensive/genui-lab/blob/main/docs/experiments/telemetry-001.md) uses 26 synthetic readings. The critical interval runs from **10:10 to 10:20 UTC** and peaks at **59.1 °C**. Use these facts to check each view.

| Representation | What to try |
| --- | --- |
| Markdown | Find the interval in a written report and inspect its source text. |
| Tool UI | Compare battery and ambient temperatures on a native React chart. |
| json-render | Trace a visible component to its key in the generated catalog tree. |
| A2UI | Inspect the messages that define a surface and bind data to it. |
| OpenUI | Compare the compact UI language with the rendered report. |
| MCP App | Switch between the 11 anomaly samples and all 26 readings. Inspect the sandbox and host messages. |

**Try a comparison.** Run Markdown and review Domain result. Switch to Tool UI and run again. Compare the highlighted interval with the report. Reject the suggested classification and inspect Shared state. Your decision changes, and the measured severity remains critical.

**Who chooses the view?** Manual mode gives you the choice. Rules and Local classifier use a presentation hint when you run the experiment. Try “brief summary” and “chart the battery trend”. The question about the vehicle stays the same.

**What does the agent do?** AG-UI carries events and shared state. The offline fixture agent follows a scripted sequence with a real approval or rejection step. The optional live service asks a model for commentary on the fixed analysis. Neither path delegates diagnosis, tool selection or UI construction to the model. The optional assistant-ui embed hosts Tool UI inside a thread.

The [inspector and evaluation tools](https://github.com/Ensive/genui-lab/blob/main/docs/experiments/release.md) expose the domain result, representation, lifecycle, protocol events and measurements. After installing dependencies, you can run all six representations offline without a model key.

## 5. What we want to measure

The [evaluation guide](https://github.com/Ensive/genui-lab/blob/main/docs/experiments/evaluation.md) explains how to reproduce the current checks. The right column describes research questions that still need evidence.

| Dimension | Evidence available today | Further research |
| --- | --- | --- |
| Performance | Analysis, adapter and host commit times | Time to first useful component and interaction readiness |
| Efficiency and cost | Payload bytes and reported model usage, when available | Cost per successfully completed task |
| Reliability | Invalid input, replay and stream recovery tests | Recovery during incremental UI updates |
| Correctness | Checks for the interval, severity, peak and other facts | Whether people reach the right conclusion |
| Stability | Semantic IDs and focused interaction tests | Focus, selection and draft retention across patches |
| Usability and accessibility | Keyboard, layout and automated accessibility checks | Task time, error rates and assistive technology studies |
| Safety | Restricted model input and sandbox checks | Adversarial tests for future capabilities |
| View selection | Rules and a local classifier tested on 12 held-out prompts | Calibration and task success on varied requests |
| Maintainability | Separate adapters with inspectable payloads | Effort to change a catalog or upgrade a protocol |

A smaller payload may omit useful data. A React commit can finish before an embedded app is usable. Compare measurements only after checking what each view delivered and where each timer stopped.

## 6. Why automotive telemetry?

Telemetry combines time series, thresholds, events, evidence and human judgment in one reproducible task. It lets us ask both “When did the deviation happen?” and “What would convince you that the classification was correct?”

One obvious anomaly in a synthetic trace gives us a baseline. It cannot establish how well a design works across users or domains. Future experiments could compare incident timelines, financial tables, infrastructure approvals, document citations, complex forms and exploratory data views.

Spacecraft Ops is an independent project. GenUI Lab can share findings with it while keeping its own experiments portable.

## 7. Who is it for?

Software architects and engineering leads can inspect trade-offs before choosing an integration. Frontend and AI engineers can trace how data reaches the screen. Product designers and researchers can test how people understand and control a result. Framework maintainers can examine where interoperability breaks down.

## 8. What the project could become

The long-term direction is an open-source research and benchmarking platform for AI-native user interfaces.

| Capability | Purpose |
| --- | --- |
| Playground | Try different representations of the same task. |
| Inspector | Trace agent execution, state, representations and interactions. |
| Benchmark | Compare implementations with reproducible tasks and explicit success criteria. |
| Research library | Publish findings, reference implementations and engineering decisions. |

A future comparison workbench could keep completed runs available side by side, let a reviewer introduce a failure and show which views recover without losing the user’s work.

## 9. The bigger question

**Which interface should the system select or construct for this person, at this moment, for this task, within the capabilities they have granted?**

A useful result from GenUI Lab is a reproducible experiment, a working implementation and a conclusion precise enough to guide a design decision. The evidence should also make clear where that conclusion stops applying.
