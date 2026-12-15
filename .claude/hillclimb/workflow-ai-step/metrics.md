# Metrics

- **Pass** (headline): Checks pass, and the Rubric passes when the case has one. Empty until rubric grades are merged for cases with a rubric.
- **Checks**: deterministic. The run ends with the expected status (COMPLETED); JSON fields equal the gold value (strings case-insensitive), are one of the allowed values, match a regex, are empty or not, or hold the gold number (counts exact, amounts within the case's tolerance); text output matches `answer_regex`; tool errors stay under `max_tool_errors`; end-state SQL is true after the run and forbidden-state SQL false.
- **Rubric**: pass/fail from the subscription-session judge (judge/JUDGE.md). Empty when the case has none.

A run that failed when the case expects it to complete, did not finish before the ceiling, or that the server refused to start (5xx) scores pass 0 on every part, rubric included; the judge does not grade it.

Side columns: `platform_error` (1 for such a run; its mean is the error rate), `latency_s` (run start to terminal status), `tool_calls`, `tool_errors`, `cost_usd` (the step's own cost log), `step_ms`, `run_status`.
