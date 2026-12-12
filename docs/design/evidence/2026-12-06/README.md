# Foundation audit evidence — 2026-12-06

Supports the [founding-prompt audit](../../founding-prompt-audit.md). Reviewed runtime commit: `9a596eb15b16502ea1248d04450ec0a21afb171b`. Environment: macOS, Node 22.23.3, pnpm 12.14.0, installed lockfile and Playwright's pinned Chromium. Runtime code and lockfile were not changed during the audit. Documentation was edited locally.

## Recorded results

| Evidence | What it establishes | Limit |
| --- | --- | --- |
| [check.log.txt](check.log.txt) | Lint, typecheck, default unit discovery and build passed | 25 reported tests include compiled copies; build has a large-chunk warning |
| [source-tests.log.txt](source-tests.log.txt) | 14 unique source tests in eight files passed | Existing nominal suite, not comprehensive invariant coverage |
| [e2e-final.log.txt](e2e-final.log.txt) | Three committed Playwright tests passed | Initial environment setup failures are described in the audit |
| [probe.json](probe.json), [probe-run.log.txt](probe-run.log.txt) | Actual approval, severity, identity, lower-limit description and emitted-event behavior | Probe records behavior; its successful execution does not mean that behavior is correct |
| [browser-observations.json](browser-observations.json), [browser-audit.log.txt](browser-audit.log.txt) | Local browser behavior with all external HTTP blocked, two plotted curves, viewport/document dimensions | No contrast certification, pixel oracle, full accessibility audit or production performance claim |

Absolute checkout paths in logs are replaced with `<repo>` and ANSI escapes are removed. Numerical results are preserved; JSON whitespace follows the repository formatter. Logs use `.log.txt` so the repository-wide `*.log` ignore rule cannot silently exclude them from a future commit. Diagnostic source files are archived as `.txt` so ordinary test discovery cannot execute them or inflate the product-suite count. The archived Playwright configuration replaces the original machine-specific checkout path with a path relative to its scratch location; test behavior is unchanged.

## Screenshots

- [Desktop light viewport, 1440 × 1000](tool-ui-1440-viewport.png).
- [Desktop dark viewport, 1440 × 1000](tool-ui-alternate-theme-viewport.png).
- [Stacked light viewport, 768 × 1000](tool-ui-768-viewport.png).
- [Full desktop page showing the oversized inspector](tool-ui-1440.png).

These are browser captures with external HTTP blocked and animations disabled. They show fallback typography because the Google Fonts request was blocked. The complete chart and both lines are visible in the full-page capture. The viewport captures intentionally show how far below the fold the result extends; they are not cropped or redesigned product mockups.

## Reproduce the committed checks

From the repository root, using the reviewed commit and its lockfile in a separate checkout if the current source has since changed:

```bash
pnpm install --frozen-lockfile
pnpm check
pnpm -r --filter './packages/**' exec vitest run src
pnpm --filter @genui-lab/web exec vitest run src
pnpm --filter @genui-lab/web exec playwright install chromium
CI=1 pnpm test:e2e
```

Browser installation requires available downloads or a preinstalled cache; browser execution needs permission to start a local server. Default test discovery includes already-built `dist` copies in five packages. Compare source-only counts until FP-G05 fixes discovery. Exact durations and generated run IDs are expected to vary.

## Reproduce the diagnostic probes

The following macOS/Linux recipe creates isolated ignored scratch files. The probes write into `/private/tmp/genui-foundation-audit-20261206`; that fixed output directory must be writable. On other platforms, edit the output paths in the copied probes before execution. Port 5187 must be free. Do not copy these recording probes into product source tests without replacing their assertions with the intended behavior.

```bash
mkdir -p .scratch/foundation-audit /private/tmp/genui-foundation-audit-20261206
cp docs/design/evidence/2026-12-06/probe.test.ts.txt .scratch/foundation-audit/probe.test.ts
cp docs/design/evidence/2026-12-06/browser.spec.ts.txt .scratch/foundation-audit/browser.spec.ts
cp docs/design/evidence/2026-12-06/playwright.config.ts.txt .scratch/foundation-audit/playwright.config.ts
pnpm --filter @genui-lab/ag-ui-adapter exec vitest run \
  --config "$PWD/packages/ag-ui-adapter/vitest.config.ts" \
  --root "$PWD/.scratch/foundation-audit" --globals
pnpm --filter @genui-lab/web exec playwright test \
  --config ../../.scratch/foundation-audit/playwright.config.ts
```

The domain/protocol probe feeds boolean and string approval values, inserts an unrelated earlier anomaly, injects a −20 °C sample, and records runner events. The browser probe permits only its local origin, runs both render modes, opens the Representation inspector, captures three widths and two themes, and records document dimensions. Their successful execution is additional audit evidence, separate from the 14 unit tests and three browser tests.
