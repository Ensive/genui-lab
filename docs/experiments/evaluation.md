# Reproducing the lab evaluations

The deterministic suite runs with `pnpm evals`. The inputs are synthetic, versioned in the repository and independent of provider credentials. Use the same Node and pnpm versions as CI. A failing assertion fails the command. Do not compare elapsed time from a single run across machines.

## What gets measured

| Experiment | Observation | Scope |
| --- | --- | --- |
| Canonical analysis | DEMO-001, 10:10–10:20 UTC, critical severity, 59.1 °C peak, five metrics and the fixture source | Each mode must present the same evidence as the validated analysis |
| Representation | Adapter duration and UTF-8 bytes printed per mode | Excludes network delivery, React layout and browser paint |
| Catalog coverage | Restrict the allowed component kinds to 4, 7, 9 and 11 and report missing kinds | Structural coverage of one Tool UI tree. No inference about model quality |
| Routing | Selected mode and mismatches against twelve labeled prompts for each strategy | Held out from training, small and intentionally simple. No population accuracy claim |
| Reliability | Reject malformed JSON, unknown versions, changed analysis and inconsistent lifecycle data, then resume at the next record | Exercises recovery at recording boundaries |
| UI stability | Browser tests compare normalized results across modes, keyboard behavior and document width at 390 and 1280 px | Chromium checks do not establish compatibility with every browser |
| Agent | Offline interrupt/resume, invalid approval types, and an opt-in real model text stream | Model latency and output vary. A successful stream does not certify the text |

The suite checks the Markdown report lines, Tool UI nodes and chart, json-render elements, A2UI data model, OpenUI literal arguments and MCP App analysis. Each adapter also receives altered inputs with the original summary. Wrong status, anomaly severity, interval or peak and a missing metric must each fail the comparison.

### Reference observations

For the December 12 release fixture, serialized payload lengths were Markdown 1,119 bytes, Tool UI 5,056, json-render 2,007, A2UI 2,127, OpenUI 1,624 and MCP App 4,439. The payloads carry different amounts of data. Tool UI includes series and MCP App includes the full analysis. The six modes are not a compression benchmark. Both routing strategies matched all 12 held-out examples. The 4-kind catalog missed five kinds, the 7-kind catalog missed two and both larger catalogs covered the fixture. Re-run after changing the fixture or adapter versions.

## Replay v1

Run from the root with a fresh absolute filename. Creation uses exclusive mode to protect previous results.

```bash
GENUI_RECORD=/tmp/genui-run-1.ndjson pnpm evals
GENUI_REPLAY=/tmp/genui-run-1.ndjson pnpm evals
```

Each UTF-8 line contains one JSON object. The fields are `version` (1), `fixture` (telemetry-demo-001), `request` (canonical task, experiment ID, mode and optional vehicle ID), `analysis` (validated domain result), `payload` (raw mode-specific value) and `events` (ordered lab events). Archive the Git SHA and lockfile alongside the recording. Keep inputs under 1,048,576 characters per line. Use local synthetic captures only.

Replay reruns the current deterministic adapter with the recorded run ID. It compares the analysis, JSON payload, event order, messages and event data, including the mode, analysis status and payload size. Event IDs and timestamps may vary. Elapsed offsets must never decrease.

The reader reports bad lines and continues at the next line, then the command fails if the provided file had any rejected rows. It never mounts a recorded component, executes code from the file or calls a provider. Changes to the recording envelope require a new version. Live protocol streams and interaction patches are outside v1.

## Router experiment

Manual mode runs exactly the chosen view. Rules match a single class of words. The bounded model fits multinomial naïve Bayes on two short training documents per class with equal priors and add-one smoothing. Both strategies run locally on at most 240 characters. Text only selects a representation. The same canonical task reaches the domain and agent regardless of routing text.

Rules abstain on conflicting matches. The model abstains on unknown vocabulary or a top-two log-score margin below 0.25. An unavailable or ambiguous choice falls back to Markdown, then the first enabled mode if Markdown is unavailable. An empty registry is an error. The Run inspector records fallback, rationale and elapsed time. Model probabilities are uncalibrated. Low confidence and selection accuracy are separate from task success.

Use Manual to override. Compare “Explain the findings in plain words”, “Plot battery vs ambient readings” and “Explore the samples in a sandbox”. For mixed intent try “plot and summarize”. Inspect the rule fallback and compare the classifier's decision.

Semantic embeddings and general LLM routing remain research alternatives. This release tests a bounded model against rules before taking on remote routing costs. Workspaces map to MCP and dashboards to Tool UI. Forms, independent tables and timelines need dedicated task fixtures before claiming routing coverage.

## Browser and model checks

Install Chromium with `pnpm --filter @genui-lab/web exec playwright install chromium`. Run `pnpm test:e2e` to launch the local development server or set `GENUI_BASE_URL` to exercise a running server. The default suite skips live inference. Set `GENUI_LIVE=1` with a configured endpoint to include it. The manual CI workflow runs a production model check on main. The public demo uses a local model. For a provider comparison, run the same opt-in test separately against each configured server, record endpoint profile, model, date, events, failures, latency and available usage, and compare the generated claims with the Domain result. There is no model quality leaderboard.

### Accessibility review

The automated baseline runs axe WCAG A/AA rules on the rendered Tool UI and inspector in both themes. Supplement it with these manual checks.

1. Tab to Run, the router and representation controls. Use the arrow keys to select a mode. Check focus at 200% zoom.
2. Run Tool UI. Compare the chart description and dashed range with the visible alert and source. Confirm the anomaly remains identifiable without color.
3. Approve and reject in separate runs. With a screen reader, verify the decision announcement, focus after the review closes and unchanged domain severity.
4. Use Left, Right, Home and End on the inspector tabs. Tab into a long payload and scroll with the keyboard. Leave the panel without trapping focus.
5. Check the sandbox interaction and its return path using the keyboard. Verify the small-screen order, long labels and horizontal overflow.
6. In live mode, cancel and retry, then remove model availability and verify fixture runs still work. Record browser, assistive technology and any outstanding failures.
