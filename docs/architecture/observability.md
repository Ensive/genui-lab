# Observability model

## Purpose

Make architectural comparison **measurable** without lying about what we can measure.

`packages/observability` records **lab lifecycle** events with monotonic offsets (`performance.now()` / compatible fallback) and derives metrics only from complete start/finish pairs.

AG-UI protocol events live in a **separate stream** (collected from `TelemetryFixtureAgent` or `HttpAgent` in `apps/web`). Do not merge or translate lab events into AG-UI events.

OpenTelemetry is **not** a dependency in M1/M2; event shapes should map cleanly later.

## Lab lifecycle events emitted by the runner today

`runExperiment` appends these to `ExperimentRun.events` on a successful path:

```text
+0.0ms   RUN_STARTED
+…       DOMAIN_ANALYSIS_STARTED
+…       DOMAIN_ANALYSIS_FINISHED
+…       REPRESENTATION_STARTED
+…       REPRESENTATION_FINISHED
+…       RUN_COMPLETED
```

On failure, `ERROR` is recorded (and the run may not reach `RUN_COMPLETED`).

### Reserved schema types (not emitted in M1/M2 runs)

The lab event enum also includes `RENDER_STARTED`, `RENDER_FINISHED`, and `INTERACTION`.

These are **schema placeholders only**. The experiment recorder does **not** append them to `run.events`.

## AG-UI protocol events (M2)

Emitted by `@genui-lab/ag-ui-adapter` (fixture agent), validated against `@ag-ui/core` schemas. Typical Run A:

```text
RUN_STARTED
TOOL_CALL_START / TOOL_CALL_ARGS / TOOL_CALL_END
STATE_SNAPSHOT
RUN_FINISHED (outcome.type = "interrupt")
```

Typical Run B (after resume):

```text
RUN_STARTED
TOOL_CALL_RESULT
STATE_DELTA / STATE_SNAPSHOT
RUN_FINISHED (outcome.type = "success")
```

Both lab and protocol streams may contain `RUN_STARTED` — inspector labels keep them distinct.

## Host, agent and comparison metrics

The runner uses elapsed milliseconds for analysis, representation construction and total run time. Adapter completion ends the runner measurement. Routing is a separate elapsed interval. The browser starts a new timer before publishing a result to React and reads it in a layout effect once the selected host subtree commits. This includes lazy loading. Browser paint, inner application readiness, chart layout, first meaningful content and task completion are separate. Unmeasured values remain null.

The server measures time to first nonempty model text from the start of the provider request. Token counts and USD cost require actual provider data. Fixture runs leave model measurements null. The Protocol and Shared state panels track agent activity. The lab lifecycle is recorded independently. The [evaluation guide](../experiments/evaluation.md) describes replay scope and mode comparisons.
