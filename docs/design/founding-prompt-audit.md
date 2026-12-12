# Founding prompt coverage audit

> Historical M2 snapshot. See the [release scope and current evidence](../experiments/release.md) for subsequent changes.

Audit date: 2026-12-06. Source: the founder's **Build GenUI Lab — foundation + first git commit** prompt, supplied again for this review. This is a requirements traceability record, not a verbatim transcript. It accounts for all 26 sections and all 26 definition-of-done bullets.

Reviewed runtime source: `9a596eb15b16502ea1248d04450ec0a21afb171b`. The working tree additionally contains the preceding cold-start documentation changes and this audit. **No runtime fixes or future milestone implementations are included in this audit.** Spacecraft Ops is separately managed.

## Verdict and status meanings

The requested first vertical slice exists, its coherent first commit exists, and the M2–M7 topics are documented and filed. M2 was implemented in later commits. The remaining problems are partial guarantees, weak acceptance coverage and missing dedicated follow-up tickets—not a missing foundation.

- **Implemented:** code/configuration exists; evidence and limits are stated below.
- **Partial:** the nominal case works or the contract exists, but an obligation is incomplete or insufficiently verified.
- **Planned / filed:** retained in a design and an existing GitHub issue; not implemented.
- **Noted:** explicitly retained here with a follow-up ID; not yet a standalone GitHub ticket.
- **Historical / unverified:** Git can establish some facts, but this audit cannot reconstruct the original terminal session or final response.

## All 26 prompt sections

| Section | Requirement coverage | Evidence | Status / remaining work |
| --- | --- | --- | --- |
| 1 — Project | Name, tagline, thesis, intent → agent/tools/state → representation → interaction research loop | [README](../../README.md), [overview](../architecture/overview.md) | Implemented/documented; remains a lab with a developer-tool surface |
| 2 — Philosophy | Deterministic authority, derived UI, controlled vocabulary, identities, patchability, inspection, measurement, adapters, offline execution, synthetic data | [ADRs](../adr/), [glossary](../../GLOSSARY.md), principle audit below | Core implemented; patching remains direction-only; broader identity guarantees need FP-G02 |
| 3 — First-commit scope | Exactly Markdown and Tool UI; five visible planned modes; no premature framework installation | [mode registry](../../packages/experiment-core/src/modes.ts), first-commit manifests | Implemented; AG-UI arrived later and is not another representation mode |
| 4 — Domain fixture | Local reproducible automotive telemetry, six requested signals, one elevated interval, no unseeded randomness | [fixture](../../packages/fixtures/src/telemetry-demo-001.ts), fixture tests | Implemented: 26 literal samples, DEMO-001, 10:10–10:20 UTC anomaly, 59.1 °C peak; literal data needs no random seed |
| 5 — Normalized result | All proposed analysis fields, renderer independence, runtime schema | [types](../../packages/domain/src/types.ts), [analysis](../../packages/domain/src/analyze.ts) | Implemented for canonical input; domain depends on Zod, not UI/protocol SDKs. Validate broader input/threshold semantics in FP-G02 |
| 6 — UI vocabulary | All 11 requested kinds, stable IDs, contracts without a universal UI framework | [components](../../packages/ui-contract/src/components.ts), [renderer](../../apps/web/src/components/renderers/ToolUiRenderer.tsx) | All 11 schemas exist; nine kinds render. DataTable/Timeline are deliberately contract-only, permitted by the prompt. Capability rejection and prop fidelity: FP-G03 |
| 7 — Workspace | pnpm, requested five core packages, small boundaries, web ownership, typed recorder | [packages](../architecture/packages.md), [runner](../../packages/experiment-core/src/runner.ts), [events](../../packages/observability/src/events.ts) | Implemented. Runner delegates domain math; event/metric definitions live in observability. No Turbo needed. Canonical expected facts exist in tests, not a separate complete expected-result fixture: FP-G05 |
| 8 — Stack | React 19, Vite 8, pnpm 12, TS, Tailwind, shadcn-style primitives, Zod, Vitest, Playwright, strict settings, simple lint | [root manifest](../../package.json), [web manifest](../../apps/web/package.json), [tsconfig](../../tsconfig.json), lockfile | Implemented and version-pinned; Biome selected. Compatibility checked locally. “Latest stable at implementation time” was not independently reconstructed |
| 9 — UI shell | Canonical task, run control, mode selector, result, inspector, desktop-first responsive layout | [App](../../apps/web/src/App.tsx), [CSS](../../apps/web/src/index.css), browser suite | Implemented; inspector content makes the page unnecessarily tall, FP-G10. Visual/accessibility evidence has narrower scope than the layout's existence |
| 10 — Two representations | Deterministic Markdown summary/metrics/anomalies/sources; native status/cards/alerts/chart/sources; both temperature signals and visible interval | [Markdown](../../packages/experiment-core/src/markdown.ts), [Tool UI adapter](../../packages/experiment-core/src/tool-ui.ts), [chart](../../apps/web/src/components/renderers/TelemetryChart.tsx) | Canonical path implemented. Unequal timestamps and below-band descriptions require FP-G02/03 |
| 11 — Abstraction | Lightweight adapters, architecture-specific payloads/renderers, raw inspection, no fake universal AST | [adapter types](../../packages/experiment-core/src/types.ts), ADR-0001 | Implemented; the Tool UI tree belongs to that representation, not every future framework |
| 12 — Inspector | Run/mode/status/time/duration, normalized JSON, Markdown source/Tool UI payload, chronological events, honest metrics/null placeholders | [Inspector](../../apps/web/src/components/Inspector.tsx), [observability notes](../architecture/observability.md) | Implemented runner inspection. Render/interaction event names are reserved, not emitted; host timing is a mount-to-animation-frame heuristic, not verified paint completion. FP-G06 |
| 13 — Architecture document | Problem, complete layer model, optional layers, control spectrum, focus on middle | [overview](../architecture/overview.md) | Documented |
| 14 — ADRs | Stable core/adapters and fixture-first decisions, reasons, consequences, rejected alternatives | [ADR-0001](../adr/0001-stable-core-framework-adapters.md), [ADR-0002](../adr/0002-fixture-first-before-model-integration.md) | Documented; additional ADR-0003 records later M2 |
| 15 — README | All 12 requested sections and both key thesis statements | [README](../../README.md) | Documented; proposed direction is labeled separately from shipped scope |
| 16 — Roadmap | M1–M7 and each named framework, routing strategy and evaluation topic | [roadmap](roadmap.md), milestone matrix below, issues #3 and #10–#17 as applicable | Planned/filed or implemented as listed below. M4/M6/M7 acceptance is narrower than topic lists: FP-G08 |
| 17 — Tests | Fixture facts/determinism, anomaly, normalized schema, Markdown, IDs, lifecycle; app/run/modes/inspector browser flows | Package source tests; [browser tests](../../apps/web/e2e/experiment.spec.ts) | Nominal coverage implemented; full command reports compiled duplicates. FP-G05; green suite does not refute reproduced defects |
| 18 — Accessibility | Semantic landmarks, focus indication, operable controls, tab/radio semantics, chart text and non-color anomaly cues | App/CSS, mode selector/inspector/chart source | Partial. Buttons support ordinary activation and focus styles exist; custom radio/tab arrow navigation and panel relationships are incomplete. No automated accessibility suite/manual report: FP-G04 |
| 19 — CI | Push/PR install, frozen lock, lint, typecheck, unit tests, build, Chromium/e2e; no deploy workflow | [CI](../../.github/workflows/ci.yml), [successful reviewed-commit run](https://github.com/Ensive/genui-lab/actions/runs/39603090142) | Implemented; no Spacecraft Ops credential blocker applies here |
| 20 — Commands | dev/build/lint/typecheck/test/test:e2e/check, documented setup | Root manifest and README | Implemented; `check` is lint → typecheck → unit tests → build; browser checks are separate |
| 21 — Code quality | Strict TS, small modules, boundaries, validated domain output/Tool UI/request; avoid premature infrastructure/provider/auth/database/general-code generation | Package manifests/source, tsconfig, ADRs | Mostly implemented. Broader input checks, renderer capabilities and M2 resume validation remain FP-G01–03; package source exports assume the current bundler/test environment |
| 22 — Visual quality | Developer-tool hierarchy, restrained tokens/typography, readable density, shared components, optional themes, no hero/chat core | App/CSS/theme/button/badge and renderers | Implemented design choices, including light/dark and subtle backgrounds. Fresh visual evidence is recorded below; quality is a review judgment, not a unit-test assertion |
| 23 — Protocol placement | All six technologies distinguished at their correct architectural layers | [protocols](../architecture/protocols.md), glossary, ADR-0003 | Documented; no new claim about current external API compatibility is made |
| 24 — Git hygiene | Initialized repo, main, exact coherent first commit, committed lock/license/ignore, checks, no secrets/generated junk, cautious publishing | First-commit metadata; tracked-file checks below | Git structure/message verified. Current pattern scan is bounded evidence. Original precommit shell state cannot be proved retrospectively |
| 25 — Definition of done | All 26 bullets mapped below | Definition-of-done table | Nominal slice present; identity and verification qualifications remain explicit |
| 26 — Execution report | Created/tree/validation/commit/ADRs/one next commit; clean final tree; stop after foundation | First-commit tree and later M2 history | First commit excludes M2. Original assistant final response and clean end-of-session state are unavailable in this repo; do not fabricate them. Current audit is not a request to recreate the first commit |

## The ten architectural principles

| Principle | Current evidence / limit | Follow-up |
| --- | --- | --- |
| Deterministic authoritative state | `analyzeTelemetry` returns equal results for equal fixtures/options | Preserve; strengthen input and lower-limit behavior, FP-G02 |
| Generated UI is derived | Both adapters consume `TelemetryAnalysis`; AG-UI state is separate | M2 rejection changes shared severity without changing domain severity; FP-G01 |
| Controlled vocabulary | Eleven Zod node kinds, output parse in Tool UI adapter | Validate renderer capabilities and relevant props, FP-G03 |
| Stable component identities | Named metric/chart/source IDs; anomaly IDs use encounter order | Same physical interval gets a different ID when an earlier interval is inserted; FP-G02 |
| Patch rather than constantly regenerate | README/design principle; keyed result currently remounts on a new run | Not implemented or a dedicated issue acceptance requirement; FP-G07 |
| Inspect every representation | Both working modes expose raw payload | Future modes covered by #11–#13 |
| Measure every experiment | Runner timings and null model fields | Per-mode measurement/recovery criteria need explicit evidence; FP-G06/08 |
| Framework code behind adapters | Domain independent; protocol package and renderer boundaries | Preserve in future issues |
| Offline without model/key | Local fixtures, deterministic adapters, bundled dependencies | Offline browser verification recorded below; dependency/browser installation still needs available artifacts |
| Synthetic data only | Literal fictional fixture and source labels; policy throughout docs | Tracked-data review found no proprietary fixture; provenance cannot be proved universally by a text scan |

## Future scope retained in existing issues

| Milestone / issue | Original scope retained | Coverage qualification |
| --- | --- | --- |
| M1 [#17](https://github.com/Ensive/genui-lab/issues/17), closed | Fixtures, domain, two representations, inspector, events, tests | Historical completion does not close defects found later |
| M2 [#3](https://github.com/Ensive/genui-lab/issues/3), closed; children #4–#7 | AG-UI lifecycle/tool/state/HITL, separate from representation | Implemented later; resume/status defects recorded in FP-G01 |
| M2.1 [#10](https://github.com/Ensive/genui-lab/issues/10), open | Optional live HTTP/model path | Later addition to the founding plan, explicitly optional |
| M3 [#11](https://github.com/Ensive/genui-lab/issues/11), open | Independent json-render, A2UI, OpenUI; same task; validity/size/TTFC/render/recovery | All named. `generated-tree` distinction unresolved; metric list lacks a complete operational acceptance protocol. FP-G06–08 |
| M4 [#12](https://github.com/Ensive/genui-lab/issues/12), open | Tool UI, generated trees, Spec Mode, AG-UI runtime; compare own shell | Topics retained, but acceptance permits only one telemetry path. Record an experiment or explicit disposition for each topic; FP-G08 |
| M5 [#13](https://github.com/Ensive/genui-lab/issues/13), open | Sandboxed telemetry explorer versus native catalog; trust boundary | Planned/filed with comparison and smoke criteria |
| M6 [#14](https://github.com/Ensive/genui-lab/issues/14), open | Rules, semantic routing, bounded decision model, general LLM; seven UI forms; accuracy/calibration/latency/cost/task success | All named, but minimum acceptance is rules + one model strategy. Original breadth is noted, not implemented or fully enforced; FP-G08 |
| M7 [#15](https://github.com/Ensive/genui-lab/issues/15), open | Schema, semantics, stability, catalog size, injection, replay, malformed streams, model comparison, accessibility | All nine topics retained. Acceptance focuses on harness/jobs/replay/a11y/one malformed case; require a per-topic result or explicit deferral; FP-G08 |

Definitions and candidate technology names are historical design intent. Verify current official versions and APIs when implementing each experiment; this audit does not select or install additional GenUI frameworks.

## Explicit follow-up backlog

These IDs make gaps durable and actionable. **They are noted here, not newly filed GitHub issues.** Existing related issues are listed where they exist; they do not automatically own newly discovered defect acceptance. Before implementation, create a scoped issue or deliberately amend the relevant issue. No issue is closed by this audit.

| ID | Priority / scope | Acceptance to carry into a ticket | Existing coverage |
| --- | --- | --- | --- |
| FP-G01 | Before further HITL work: strict resume and authority separation | Reject invalid/nonboolean approval payloads and mismatched resume entries; boolean rejection changes disposition only; domain-derived severity stays intact. Regression for `"false"` coercion and reject/critical case | M2 is closed; no open defect ticket |
| FP-G02 | Before broader fixtures/patching: domain identity and input semantics | Preserve an interval identity when earlier unrelated data is inserted; validate fixture/options at the chosen boundary; define invalid/empty/time-order policy and below-band extremes/descriptions; keep canonical expected results explicit | Principles/tests exist; no dedicated open hardening ticket |
| FP-G03 | Before external/generated trees: faithful representation contracts | Align series by timestamp with visible gaps; avoid unsupported directional claims; declare rendered versus contract-only kinds; reject/fallback for unsupported kinds; honor or constrain Heading level/Grid columns/Stack gap | #11 will depend on trustworthy rendering; current defect/capability work is not separately filed |
| FP-G04 | Baseline accessibility before expanding modes | Complete native or composite radio/tab keyboard/focus/panel behavior; test keyboard-only run/mode/inspection/HITL; verify chart description/non-color cues and both themes; record manual limitations | #15 has future a11y, but M1 promised a baseline already |
| FP-G05 | Before reporting comparative results: test/evidence integrity | Exclude compiled test copies; run before and after build with equal unique source-case counts; add expected canonical facts and cross-representation semantic tests, invalid-input and error lifecycle regressions where meaningful | Existing source suites, future #15; no standalone test-discovery ticket |
| FP-G06 | With first measured M3 slice: observation contract | Define measured start/end for bytes, validity, first meaningful component, render/interaction, failure recovery and task completion; correlate real host events to run IDs; distinguish runner completion from host readiness; keep unavailable metrics null | Observability docs reserve events; #11/#15 list measurements without full host contract |
| FP-G07 | First incremental UI experiment: patch and interaction stability | Version/replay an update sequence; retain unchanged semantic IDs, focus/selection/drafts; define replace/reset behavior; prove deterministic incremental rendering before any model claims | Principle in README/M1; broad stability in #15; no explicit patch experiment acceptance |
| FP-G08 | Before closing future milestones: preserve original breadth | Per named M3 measurement, M4 topic, M6 strategy/form/metric and M7 category, attach an experiment result, scoped child ticket, or explicit reasoned defer/reject decision. A smaller first slice does not silently fulfill the full list | #11/#12/#14/#15 retain topics; minimum acceptance is narrower |
| FP-G09 | Cold-start documentation | Portable workflow without local-only skills; point new sessions at this audit; retain source/gap/status evidence; distinguish proposal from accepted roadmap; keep setup and CI claims reproducible | Local cold-start changes plus this audit; publication remains pending |
| FP-G10 | Presentation follow-up: inspector and offline typography | Bound raw-payload scrolling while keeping controls and result usable; preserve keyboard access and readable content at laptop widths. Choose system fonts or self-host if identical offline typography is required; external-font failure already leaves the app functional | Fresh screenshots show a 6,438 px desktop page with the Representation tab open; no dedicated issue |

## Original definition of done: all 26 bullets

| # | Founding obligation | Current evidence / qualification |
| --- | --- | --- |
| 1 | Repository initialized | Git history and `main` exist |
| 2 | Dependencies install | Frozen install succeeded in this audit; lockfile unchanged |
| 3 | Web app runs | Browser execution result below |
| 4 | Deterministic fixture | Literal 26-sample fixture and source tests |
| 5 | Normalized analysis | `TelemetryAnalysisSchema` and deterministic analysis tests |
| 6 | Markdown works | Deterministic adapter, source test and browser flow |
| 7 | Tool UI works | Native renderer and browser flow |
| 8 | Chart renders synthetic telemetry | Both series in Recharts; browser/visual evidence below; unequal-series concern FP-G03 |
| 9 | Anomaly clearly represented | Alert, labeled time interval, text summary and dashed chart boundary; visual evidence below |
| 10 | Inspector normalized data | Domain tab and browser assertion |
| 11 | Inspector representation | Markdown source and Tool UI payload; browser assertion |
| 12 | Inspector lifecycle | Runner event list and browser assertion; reserved host event names are not emitted |
| 13 | Honest timing | Recorded runner intervals; null model metrics; host timing qualification FP-G06 |
| 14 | Stable semantic IDs | Canonical fixture/metrics pass; updates can change anomaly identity, FP-G02 |
| 15 | Architecture overview | `docs/architecture/overview.md` |
| 16 | ADR-0001 | Present with decision and alternatives |
| 17 | ADR-0002 | Present with decision and alternatives |
| 18 | Portfolio-quality README | All requested content present; quality is a review judgment |
| 19 | Unit tests pass | 14 unique source tests pass; default reports 25 including duplicates |
| 20 | Typecheck passes | Fresh `pnpm check` pass |
| 21 | Lint passes | Fresh `pnpm check` pass; inherited non-failing Biome deprecation notice |
| 22 | Production build passes | Fresh build pass, with large-chunk warning |
| 23 | CI workflow exists | Frozen install + required checks + browser job in tracked YAML; historical success linked above |
| 24 | No API key required | Fixture paths have no provider integration; browser/offline result below |
| 25 | No proprietary data/code | Synthetic fixture and bounded tracked-file review; no universal provenance claim |
| 26 | First Git commit created | `dff0fe17e4fdb500d2478a50badb387fad882831` — `feat: bootstrap GenUI Lab experiment foundation` |

## Verification record

Environment: macOS, Node `22.23.3`, pnpm `12.14.0`; runtime source unchanged. The validation applies to the current source, not a rerun of the historical first commit.

- Frozen dependency install: passed; 203 packages added from cache, no downloads; committed lockfile unchanged.
- `pnpm check`: passed lint, typecheck, default unit discovery and build. It reported **25 passes**, which include compiled duplicates.
- Source-only unit run: **14 unique tests passed** across eight source test files. This is the meaningful source-suite count; the separate diagnostic probe below is not added to it.
- Build: JS bundle **1,040.12 kB / 299.64 kB gzip**; existing >500 kB chunk warning. No performance target or optimization outcome is claimed.
- Committed Playwright suite: **3 passed (8.1 s)** after installing its pinned Chromium browser. The first attempt was blocked by sandbox localhost binding, and the authorized retry initially found a missing executable; neither was an application failure.
- Additional audit browser probe: **1 passed (4.9 s)** with external HTTP blocked. Markdown, Tool UI, two SVG chart curves, theme switching and the reject interaction rendered. No document-wide horizontal overflow at widths 1,440 / 1,280 / 768 px. This diagnostic is separate from the three committed browser tests and does not prove complete accessibility or chart semantics.
- Offline qualification: `index.html` requests Google Fonts. The blocked request left both representations functional with fallback fonts. This is functional offline support, not zero external requests or identical connected/offline typography.
- Visual review: the captured light/dark layouts have a restrained developer-tool hierarchy and explicit severity/anomaly labels; the 768 px layout stacks its regions. The Representation inspector stretches the document to **6,438 px** at both desktop widths and **8,166 px** at 768 px. Bound its scrolling before calling the interface polished for extended use (FP-G10). Contrast and keyboard conformance were not certified by screenshots.
- Direct manifests: all eight workspace manifests use exact external dependency versions; workspace references are intentional. Domain/UI-contract/observability depend only on Zod at runtime.
- Tracked-file review: no generated dependency/build/IDE paths found; no matches for the bounded private-key/GitHub/provider/AWS token patterns checked. This is not a full secret-history or provenance audit.
- First commit: exact requested message verified; five requested core packages present; AG-UI absent from its package manifests and added in later history. The original final assistant message and shell cleanliness are not recoverable evidence.

### Diagnostic probes

An isolated, ignored audit probe exercised current source through Vitest's existing resolver. The raw Node attempt could not resolve the packages' source `.ts` exports and `.js` import specifiers; this is a harness limitation, not a claimed application failure. The supported test harness produced:

| Input / action | Observed behavior | Interpretation |
| --- | --- | --- |
| Resume with `{ approved: "false" }` | `classificationApproved: true` | Invalid payload is coerced into approval; FP-G01 |
| Resume with `{ approved: false }` on critical case | Shared `status: warning`; domain `status: critical` | Disposition and measured severity diverge; FP-G01 |
| Insert an earlier separate hot interval | Existing interval ID changes `...001` → `...002` | Identity is positional across revisions; FP-G02 |
| One −20 °C sample among normal samples | Warning with chart summary saying temperature “rises above” the band | Lower-limit policy is only partly specified; the chart description is false for this input; FP-G02/03 |
| Run Tool UI experiment | Six runner lifecycle events; no render/interaction events | Confirms documented reserved-event distinction, FP-G06 |

The probe records failures; it is not a regression suite asserting that these behaviors are correct. The [evidence bundle and reproduction instructions](evidence/2026-12-06/README.md) preserve validation logs, source probe outputs and screenshots. Logs retain their measurements; absolute checkout paths and ANSI formatting are sanitized. The recommended next implementation is a scoped baseline-hardening slice, starting with approval/disposition semantics, before making new comparison claims.
