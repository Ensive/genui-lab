# GenUI Lab

**An instrumented laboratory for generative, agentic, and intelligent user interfaces.**

[Open the lab](https://genui.ensive.dev) · [Project overview](docs/project-overview.md) · [Run the evaluations](docs/experiments/evaluation.md) · [Architecture](docs/architecture/overview.md) · [Operations](docs/operations.md)

> GenUI Lab does not ask which framework is “best.” It asks which architectural boundary and UI-generation strategy works best for a given interaction.

The same task is executed through multiple UI architectures so control, latency, state behavior, safety, observability, and UX can be compared empirically.

Experimental research project. APIs will evolve. [Ensive/genui-lab](https://github.com/Ensive/genui-lab) is the canonical public repository.

## First experiment

**When did battery temperature deviate from normal for DEMO-001?** Run [Telemetry 001](docs/experiments/telemetry-001.md). The synthetic input has a critical interval from 10:10 to 10:20 UTC and a peak of 59.1 °C.

1. Run **Markdown**. Inspect the Domain result and Representation tabs.
2. Switch to **Tool UI** and run again. Compare the shaded interval with the text. Reject the suggested classification and inspect Shared state. The measured severity remains critical.
3. Enable **Embed assistant-ui** for the same tool result in a thread. Try the **MCP App** and filter to anomaly intervals.
4. Switch Routing to **Rules** or **Local classifier**. Try “plot battery vs ambient readings” and “brief summary”. Inspect the choice and its rationale in Run.
5. Where configured, switch AG-UI source to **Live agent** to watch real model text events in Protocol. Generated text can be inaccurate. Compare each claim with the measured result.

## Architecture

```mermaid
flowchart LR
  A[Synthetic fixture] --> B[Deterministic analysis]
  B --> C[Representation adapter]
  R[Manual, rules or classifier] --> C
  C --> D[Renderer]
  D --> I[Inspector]
  B --> I
  C --> I
  B --> F[Fixture agent and review]
  L[Server with fixed task and model] --> P[AG-UI events]
  F --> P
  P --> I
```

| Mode | What to inspect |
| --- | --- |
| Markdown | Deterministic prose, metrics, anomaly and sources |
| Tool UI | Controlled native components and a two-series chart, with optional assistant-ui host |
| json-render | A generated catalog tree and its element keys |
| A2UI | A bounded declarative message sequence |
| OpenUI | A compact language document interpreted by its renderer |
| MCP App | A packaged explorer in a sandboxed frame with a constrained host bridge |

The generated tree experiment uses json-render. Each adapter keeps its own payload shape. AG-UI carries lifecycle, state and interaction events independently of the view. Fixture generation, analysis, routing and all six representations work without an inference service. Stable semantic identities let the inspector correlate evidence. Unknown measurements stay unavailable. Use synthetic data only.

## Quick start

Use Node 22.23+ on the 22.x line and pnpm 12.14.0. From a clean checkout run the following.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Vite. Choose Fixture agent. After dependencies are installed this path works offline. Install Chromium separately while online for browser tests.

```bash
pnpm --filter @genui-lab/web exec playwright install chromium
pnpm check
pnpm evals
pnpm test:e2e
```

| Root command | Scope |
| --- | --- |
| `pnpm lint` | Biome format and lint checks |
| `pnpm typecheck` | Strict TypeScript across the workspace |
| `pnpm test` | Source unit and server integration tests |
| `pnpm build` | Packages and browser bundle |
| `pnpm check` | Lint, typecheck, tests and build |
| `pnpm evals` | Semantic checks, routing, catalog coverage, replay and malformed input |
| `pnpm test:e2e` | Playwright and axe, using Vite or `GENUI_BASE_URL` |
| `pnpm release` | Browser and Node service in `apps/web/dist` |

### Optional live model

The production service runs a small loopback model. For local inference, start an OpenAI-compatible server on the same machine and set both `LOCAL_MODEL_URL` and `LOCAL_MODEL_NAME` as shown in [the template](.env.example). Alternatively set `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` on the server and configure a spending cap. Never use a Vite-prefixed key. Keep the file local.

```bash
cp -n .env.example .env.local
# Edit .env.local before starting the server.
pnpm release
node --env-file=.env.local apps/web/dist/server.mjs
```

Visit http://127.0.0.1:8080. With no provider configured, the fixture path works and Live is disabled. Start without any env file using `node apps/web/dist/server.mjs`. Serve this directory **only through the bundled server** which limits public asset access. For an explicit model check run `GENUI_BASE_URL=http://127.0.0.1:8080 GENUI_LIVE=1 pnpm test:e2e` in another terminal. Live mode sends only the fixed synthetic task. It has no authority to alter measurements or execute tools.

## Repository structure

| Path | Responsibility |
| --- | --- |
| `apps/web` | React shell, renderers, inspector, sandbox, Node server, browser tests and evals |
| `packages/domain`, `packages/fixtures` | Analysis and reproducible inputs |
| `packages/ui-contract` | Controlled component schemas |
| `packages/experiment-core` | Representation adapters, routing and runner |
| `packages/observability`, `packages/ag-ui-adapter` | Separate lab and agent event contracts |
| `ops`, `.github/workflows` | Host provisioning, release, rollback and CI |
| `docs` | Architecture, decisions, design history and experiments |

## Roadmap

The [milestone track](docs/design/roadmap.md) spans the deterministic foundation, AG-UI, declarative rendering, assistant-ui, MCP Apps, routing and reliability. Read the [release scope and limits](docs/experiments/release.md) alongside the [original audit](docs/design/founding-prompt-audit.md). The next useful comparison is a reproducible update that preserves focus and local state across two renderers. See [AGENTS.md](AGENTS.md) for a cold start.

## License

[MIT](LICENSE)
