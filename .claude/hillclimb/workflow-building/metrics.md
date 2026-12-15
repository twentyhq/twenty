# Metrics

- **Pass** (headline): Checks pass and Behavior passes, and the Rubric passes when the case has one.
- **Checks**: deterministic, on what the agent built and on what it did when it ran.
  - *Built*: a workflow was saved; its trigger type, event and step types match the case; required text (a field, a value, a cron) appears in its trigger or steps; it is active or not, as the request implies.
  - *Ran*: the runner fires the case's events (creates or updates records over GraphQL, or runs the version with a payload) and reads every run started after them. No run may end FAILED or STOPPED, runs must finish unless the case has a delay, and the run count stays within `min_runs`/`max_runs`.
  - *Effect*: end-state SQL is true after the runs and forbidden-state SQL false. This is what catches a workflow that saves fine and never does anything.
- **Behavior**: the chat turn ended the way the request calls for (built, asked, proposed), as in the Ask AI chat eval.
- **Rubric**: pass/fail from the subscription-session judge (`judge/JUDGE.md`), for what a check cannot see.

When the agent leaves a workflow in draft and the case fires record events, the runner activates the latest draft itself and records `activated_by_harness`: whether the agent should have activated it is the `active` check's job, not the firing's.

Side columns: `platform_error`, `latency_s` (the chat turn), `tool_calls`, `tool_errors`, `workflow_status`, `activated_by_harness`, `runs`.
