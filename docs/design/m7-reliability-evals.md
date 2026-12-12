# Design: M7 — Reliability / evals

**Implemented scope** is recorded in [the release notes](../experiments/release.md). The original design below includes longer-term research questions.
**GitHub:** [#15](https://github.com/Ensive/genui-lab/issues/15)  
**Depends on:** Multiple modes + optional model paths (M2.1 / M3 / M6).

## Goal

Make architecture differences **testable** at scale:

- Schema validity
- Semantic assertions on `TelemetryAnalysis` and representations
- UI stability tests (non-brittle)
- Catalog-size experiments
- Prompt injection tests (where models exist)
- Replay of recorded runs / streams
- Malformed stream recovery
- Model comparison (when multiple providers/models are wired)
- Accessibility evaluation

## Constraints

- Prefer deterministic fixtures for CI; gate flaky/model tests behind explicit flags
- Never invent quality scores — report measured pass/fail and honest timings
- Keep eval harness separate from product UI where possible

## Acceptance criteria

- [x] Documented eval runner command(s) from repo root
- [x] CI job for deterministic subset
- [x] Optional nightly / manual job for model-backed evals
- [x] Accessibility baseline automated where trivial; manual checklist documented
- [x] Replay format documented and versioned

## Out of scope

Becoming a general LLM benchmark platform unrelated to GenUI architectures.
