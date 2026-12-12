# Design specs (roadmap)

These documents capture milestone intent so **new agent sessions can continue without the original founding prompt or prior chat history**.

Full table + ordering: **[roadmap.md](./roadmap.md)**.

[Release evidence](../experiments/release.md) supersedes this historical assessment and proposed sequencing in **[direction-and-cold-start.md](./direction-and-cold-start.md)**. Read it when returning after a gap or selecting new work; it records baseline concerns and the separation from Spacecraft Ops.

Original requirements and verification: **[founding-prompt-audit.md](./founding-prompt-audit.md)**. Use its section matrix and follow-up IDs to check scope before implementation or milestone closure.

| Milestone | Status | Design doc | GitHub |
| --- | --- | --- | --- |
| M1 — Foundation | Done on `main` | [m1-foundation.md](./m1-foundation.md) | [#17](https://github.com/Ensive/genui-lab/issues/17) (closed) |
| M2 — AG-UI fixture | Done on `main` | [m2-ag-ui.md](./m2-ag-ui.md) | [#3](https://github.com/Ensive/genui-lab/issues/3) (closed) |
| M2.1 — Live agent | Implemented (optional) | [m2.1-live-agent.md](./m2.1-live-agent.md) | [#10](https://github.com/Ensive/genui-lab/issues/10) |
| M3 — Declarative GenUI | Implemented | [m3-declarative-genui.md](./m3-declarative-genui.md) | [#11](https://github.com/Ensive/genui-lab/issues/11) |
| M4 — assistant-ui | Implemented | [m4-assistant-ui.md](./m4-assistant-ui.md) | [#12](https://github.com/Ensive/genui-lab/issues/12) |
| M5 — MCP App | Implemented | [m5-mcp-app.md](./m5-mcp-app.md) | [#13](https://github.com/Ensive/genui-lab/issues/13) |
| M6 — Intelligent routing | Implemented | [m6-intelligent-routing.md](./m6-intelligent-routing.md) | [#14](https://github.com/Ensive/genui-lab/issues/14) |
| M7 — Reliability / evals | Implemented | [m7-reliability-evals.md](./m7-reliability-evals.md) | [#15](https://github.com/Ensive/genui-lab/issues/15) |

## How a new agent should start

1. Read root [`AGENTS.md`](../../AGENTS.md)
2. Read [`GLOSSARY.md`](../../GLOSSARY.md) + ADRs in [`docs/adr/`](../adr/)
3. Read [roadmap.md](./roadmap.md) + the design doc for the issue under consideration
4. Read the direction review, resolve the selected slice's open decisions, record acceptance, break down work, and implement with relevant validation. Slash-command skills are optional local shortcuts, not fresh-clone prerequisites.

## Invariants (all milestones)

- Same canonical task: Telemetry 001 (`DEMO-001`) unless a milestone explicitly adds a second experiment.
- Authoritative state stays in `@genui-lab/domain` fixtures/analysis.
- Protocols ≠ representations (see [`../architecture/protocols.md`](../architecture/protocols.md)).
- Core paths remain useful offline after `pnpm install` unless the milestone is explicitly model-backed (M2.1, parts of M6/M7).
- Never invent LLM metrics; never use proprietary data.
