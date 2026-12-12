# GenUI Lab — agent notes

Experimental research lab for generative, agentic, and intelligent user interfaces.

**Thesis:** GenUI Lab does not ask which framework is “best.” It asks which architectural boundary and UI-generation strategy works best for a given interaction.

**Core loop:**

```text
deterministic domain analysis → representation adapter → renderer → inspector
                         ↘ AG-UI protocol (fixture or optional live service)
```

Same task, multiple architectures — so control, latency, state behavior, safety, observability, and UX can be compared empirically.

## Cold-start (new conversation)

You do **not** need the founding chat prompt. Read in order:

1. This file  
2. [`GLOSSARY.md`](GLOSSARY.md)  
3. [`docs/adr/`](docs/adr/) (0001–0003)  
4. [`docs/design/roadmap.md`](docs/design/roadmap.md)  
5. [`docs/design/direction-and-cold-start.md`](docs/design/direction-and-cold-start.md) — independent project direction, baseline concerns, and portable workflow
6. The release scope, then the current issue and relevant design doc

Then: resolve the slice's open decisions → record its specification and acceptance → break down work → implement and validate. Local slash-command skills are optional shortcuts; the linked cold-start procedure works without them.

**Project boundary:** Spacecraft Ops has its own repository and session. GenUI Lab retains its UI-architecture research thesis and Telemetry 001 baseline. See the direction review for proposed sequencing; existing issue acceptance remains explicit.

## Current state

Telemetry 001 has six working modes. Markdown and Tool UI are the baselines. json-render owns the generated tree experiment. A2UI and OpenUI retain separate adapters. MCP App runs in a sandbox. assistant-ui is an optional Tool UI embed. AG-UI streams independently via a fixture or a server with optional inference.

Read the [release scope](docs/experiments/release.md), [evaluation guide](docs/experiments/evaluation.md) and [operating guide](docs/operations.md). The [founding audit](docs/design/founding-prompt-audit.md) and direction review are historical. The [roadmap](docs/design/roadmap.md) links designs and issue acceptance. Check GitHub for new work before selecting a slice. A proposed follow-up is a deterministic interaction patch comparison, subject to a new issue.

Use Node 22.x (22.23+) and pnpm 12.14.0. Run `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm evals`, `pnpm test:e2e` and `pnpm release`. Install Chromium with `pnpm --filter @genui-lab/web exec playwright install chromium`. The no-key path uses `pnpm dev` or `node apps/web/dist/server.mjs` after release build. For opt-in inference copy [.env.example](.env.example) to .env.local, set both local model fields or the server-only OpenRouter settings, and run `node --env-file=.env.local apps/web/dist/server.mjs`. Set `GENUI_BASE_URL=http://127.0.0.1:8080 GENUI_LIVE=1` for the live Playwright test. Keep secrets out of public assets and commits.

## Before you change code

1. Read [docs/architecture/overview.md](docs/architecture/overview.md)  
2. Read ADRs — especially ADR-0001, ADR-0002, ADR-0003  
3. Use vocabulary from [GLOSSARY.md](GLOSSARY.md)  
4. Read the milestone design under [docs/design/](docs/design/)  

## Package boundaries

| Package / app | Owns | Must not |
| --- | --- | --- |
| `packages/domain` | Telemetry types, anomaly analysis, `TelemetryAnalysis` | Import React / UI frameworks |
| `packages/fixtures` | Deterministic synthetic telemetry + canonical task | Proprietary data, unseeded randomness |
| `packages/ui-contract` | Controlled component vocabulary, stable IDs | Premature mega-framework |
| `packages/experiment-core` | Runs, render modes, representation adapters | Domain math; AG-UI event ownership |
| `packages/observability` | Lab lifecycle events + honest timing | Invented LLM metrics; AG-UI types |
| `packages/ag-ui-adapter` | AG-UI protocol + fixture agent | Become a render mode; own domain truth |
| `apps/web` | Shell, renderers, inspector, HITL | Be domain source of truth |

## Hard constraints

- Authoritative domain state is deterministic; UI is a representation.  
- Stable semantic IDs — never array indexes as identities.  
- No fake universal AST (ADR-0001).  
- Fixture-first before models (ADR-0002); core works without API keys.  
- Do not invent TTFT / tokens / cost.  
- Each selectable mode must work end to end.
- Synthetic data only.  

## Validation

```bash
pnpm install
pnpm check
pnpm test
pnpm test:e2e
pnpm dev
```

## Design & architecture index

| Doc | Purpose |
| --- | --- |
| [docs/design/roadmap.md](docs/design/roadmap.md) | Full M1–M7 track + issue links |
| [docs/design/README.md](docs/design/README.md) | Design doc index |
| [docs/architecture/overview.md](docs/architecture/overview.md) | Layers + control spectrum |
| [docs/architecture/packages.md](docs/architecture/packages.md) | Workspace ownership |
| [docs/architecture/protocols.md](docs/architecture/protocols.md) | Why protocols ≠ representations |
| [docs/architecture/observability.md](docs/architecture/observability.md) | Lab vs protocol observability |
| [docs/experiments/telemetry-001.md](docs/experiments/telemetry-001.md) | First experiment |
| [README.md](README.md) | Public overview |

## Agent skills

### Issue tracker

GitHub Issues on [Ensive/genui-lab](https://github.com/Ensive/genui-lab) via `gh`. See [docs/agents/issue-tracker.md](docs/agents/issue-tracker.md).

### Triage labels

`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See [docs/agents/triage-labels.md](docs/agents/triage-labels.md).

### Domain docs

Single-context: [GLOSSARY.md](GLOSSARY.md) + [docs/adr/](docs/adr/). See [docs/agents/domain.md](docs/agents/domain.md).

### Parallel work

Independent tasks use a git worktree at `.worktrees/<branch>`. Follow the `using-git-worktrees` skill. Do not commit worktree contents.
