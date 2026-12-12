# Direction and cold-start review

> Historical M2 snapshot. See the [release scope and current evidence](../experiments/release.md) for subsequent changes.

Reviewed 2026-12-06 against `9a596eb15b16502ea1248d04450ec0a21afb171b`, the current local checkout and latest repository commit returned by GitHub. Spacecraft Ops now has its own repository and Codex session. Its delivery backlog and readiness claims do not govern GenUI Lab.

**Assessment:** enough documentation to understand and resume the lab without this conversation; additional experiment decisions and baseline repairs are needed before unattended M3 implementation. The direction below is a recommendation. Existing GitHub issues retain their published scope until deliberately revised.

## Recommended purpose

Keep **GenUI Lab** as an engineering research workbench for AI interfaces. Help AI application engineers, product designers and technical reviewers determine when a fixed tool interface, declarative generated interface or sandboxed application serves a task well, and what each costs in reliability, latency, accessibility and maintenance.

The useful output is a reproducible experiment with inspectable evidence, a working reference implementation and a bounded conclusion. Framework integrations support those experiments. Spacecraft Ops can consume findings later through explicit, versioned reuse; neither project should require the other's checkout or release cycle.

Keep Telemetry 001 as the initial comparison task. Vehicle telemetry is a fixture context, not a commitment to build a vehicle product. Add another task only when it tests a new interaction property, such as reviewing/editing a proposal or comparing alternatives. Generalize domain interfaces when that second task demonstrates the need.

## Questions the lab should answer

| Question | Experiment / useful evidence |
| --- | --- |
| When does generated UI help? | Same task and authoritative result in Markdown, fixed Tool UI and one declarative path; measure completion, errors and interaction effort. Internal trials and external user studies are reported separately. |
| Can updates preserve user control? | Stream revisions while a person has focus, a selection or an unfinished edit; record preserved state, unwanted resets and recovery. |
| How do approaches fail? | Invalid components, incomplete streams, unavailable tools and cancelled runs; inspect visible failure, fallback and recoverability. |
| What does live generation add? | Hold the renderer/task constant; compare fixture and optional model producers with actual usage and timing, including failed attempts. Fixture timings are not model timings. |
| When should representation change? | Multiple tasks with declared constraints and acceptable choices; compare routing against fixed choices and let the user override. An author's preferred mode label alone does not establish task success. |

The workbench should grow toward a task/variant selector, comparable result panes, representation and protocol inspection, a replay timeline, and a concise experiment report. These are proposed capabilities, not current features.

## Recommended delivery sequence

1. **Repair the comparison baseline.** Reproduce the source concerns below, fix relevant invariants, and add meaningful regressions. Establish a small deterministic evaluation slice from M7 now.
2. **Scope one M3 experiment.** Select one declarative adapter using current official documentation and a stated hypothesis. Keep the existing Markdown/Tool UI baselines. Resolve whether `generated-tree` has a distinct research purpose before enabling it.
3. **Prove the comparison workflow.** Capture run inputs, versions, raw representations, failures and measured results. Add a second adapter when it tests a meaningful architectural difference. This proposes smaller slices of #11; it does not mark its existing three-stack acceptance complete.
4. **Add optional live generation through M2.1.** Keep offline fixtures. A live path is required for claims about model generation, latency and usage; it is not required for deterministic renderer experiments.
5. **Use M4/M5 for specific questions.** Study shell/runtime ownership and sandbox/host boundaries independently. They need not be mandatory sequential prerequisites for every later experiment.
6. **Route only after useful alternatives exist.** M6 needs varied tasks and measured tradeoffs. Extend M7 throughout each slice, then broaden the matrix as capabilities arrive.

Each experiment declares its question, task, input/version manifest, variables held constant, variants, success/failure criteria, measurements, limitations and continue/change/stop decision. A small negative result is useful; installing a framework is not a result.

## What the current documentation already provides

| Cold-start need | Existing source | Assessment |
| --- | --- | --- |
| Purpose, shipped/planned state, setup | [README](../../README.md), [AGENTS](../../AGENTS.md) | Sufficient for orientation; M1/M2 shipped, two working representation modes, fixture protocol |
| Vocabulary and architecture decisions | [Glossary](../../GLOSSARY.md), [ADRs](../adr/), [architecture](../architecture/overview.md) | Strong separation of domain, protocol, representation and rendering |
| Canonical input and expected output | [Telemetry 001](../experiments/telemetry-001.md), fixture/domain source | Sufficient for the nominal case; insufficient as a full evaluation matrix |
| Roadmap and implementation intent | [Roadmap](roadmap.md), [milestone designs](README.md), GitHub issues | Enough to resume discovery; M3 still leaves adapter scope and generation strategy open |
| Portable contributor workflow | Root scripts, CI, tracked worktree skill | Slash-command workflows depend on optional local tooling; use the plain workflow below |

GitHub readback found 14 issues: seven closed, seven open. Open issues are #9–#15; #9 is a repository-home decision and #10–#15 are the future milestone work. [CI run 39603090142](https://github.com/Ensive/genui-lab/actions/runs/39603090142) succeeded for the reviewed commit. This is existing CI evidence, not a fresh local test run or proof of the untested cases below.

## Baseline concerns to carry into implementation

These concerns were initially identified by source inspection. The subsequent [founding prompt audit](founding-prompt-audit.md) records fresh validation and diagnostic reproductions for a subset, plus the complete original-scope mapping. They remain unresolved in GenUI Lab; changes in Spacecraft Ops do not automatically fix this repository. Use the audit's follow-up IDs when creating scoped GenUI Lab work items; Spacecraft Ops issue numbers are not this repo's tickets.

| Concern | Source evidence | Required behavior / check |
| --- | --- | --- |
| Approval payload coercion | [`telemetry-fixture-agent.ts`](../../packages/ag-ui-adapter/src/telemetry-fixture-agent.ts) uses `Boolean(payload.approved)` | A string such as `"false"` must not become approval; validate the declared boolean schema and invalid resume cases. |
| Human disposition versus measured status | Same file changes shared-state `status` to `warning` after rejection | Keep classification approval separate from deterministic analysis severity; rejecting a classification must not imply improved telemetry. |
| Chart correspondence | [`TelemetryChart.tsx`](../../apps/web/src/components/renderers/TelemetryChart.tsx) joins series by array position | Align timestamps explicitly and preserve missing values; test unequal/offset series. |
| Identity and directional limits | [`analyze.ts`](../../packages/domain/src/analyze.ts) numbers anomaly intervals by encounter order and uses an upper peak for severity | Define stability under inserted earlier intervals and an explicit lower-limit policy; test both sides of the band. |
| Unsupported UI kinds | [`ToolUiRenderer.tsx`](../../apps/web/src/components/renderers/ToolUiRenderer.tsx) falls through to `null` | Validate external generated input and expose unsupported content with a useful fallback. |
| Keyboard interaction | [`ModeSelector.tsx`](../../apps/web/src/components/ModeSelector.tsx), [`Inspector.tsx`](../../apps/web/src/components/Inspector.tsx) add radio/tab roles without corresponding arrow-key/focus behavior | Use native controls or complete the keyboard, focus and panel relationships; verify the critical flow manually and in browser tests. |
| Test discovery after builds | Package Vitest configs generally lack a source-only include; package TypeScript builds include `src` tests in `dist` | Ensure a build does not cause compiled test copies to count as new tests; verify discovery before/after build. |

## Portable cold-start procedure

1. Read `AGENTS.md`, `GLOSSARY.md`, ADR-0001–0003, this review, and the roadmap. Confirm the working directory is GenUI Lab. Inspect Git status and preserve unrelated local work.
2. Read the selected GitHub issue, its milestone design and relevant source. If GitHub is unavailable, use local designs for orientation and state that issue status could not be verified.
3. Write a bounded work packet: research question or defect, allowed paths, dependencies, expected observable outcome and validation. Resolve only the decisions needed for that slice. The recommendation above does not silently replace issue acceptance.
4. Use the versions declared in `package.json` and the lockfile. Install with `pnpm install --frozen-lockfile`. For browser checks, install Chromium with `pnpm --filter @genui-lab/web exec playwright install chromium` (CI also installs system dependencies).
5. For implementation, run relevant checks and the repository's required validation; record the actual commit, environment and results. For documentation-only changes, check links and consistency. No prior test result transfers automatically to a changed checkout.
6. Report shipped versus proposed behavior, evidence, remaining risks and the next dependency-ready step. Update affected docs with the implementation.

`/grill-with-docs`, `/to-spec`, `/to-tickets` and `/implement` are optional local shortcuts. Only `.agents/skills/using-git-worktrees/SKILL.md` is tracked in this checkout. A fresh clone can follow the steps above without installing the author's skill collection or recovering chat history.

Suggested fresh-session prompt:

> Work in GenUI Lab. Read AGENTS.md and its cold-start references. Spacecraft Ops is managed separately. Inspect current source and issues, then select a bounded baseline-hardening or M3 experiment slice with explicit acceptance and measurements. Resolve open scope before implementation; preserve the offline canonical task and framework adapter boundaries. Report evidence and update the handoff documents.
