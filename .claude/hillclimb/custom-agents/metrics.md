# Metrics

- **Pass** (headline): Checks pass (when the case has any), and the Rubric passes when the case has one. Empty until rubric grades are merged for cases with a rubric.
- **Checks**: deterministic. `run` cases complete; the reply holds the gold numbers (counts exact, amounts within 2%), matches `answer_regex` and not `answer_not_regex`; structured replies hold the gold numbers per field; tool calls stay under `max_tool_calls`; trigger cases started at least `min_turns` agent turns; end-state SQL is true after the run and forbidden-state SQL false. Trigger cases are otherwise graded on the database alone.
- **Rubric**: pass/fail from the subscription-session judge (judge/JUDGE.md). Empty when the case has none.

A run whose agent turn failed, that did not end before the ceiling, or that the server refused (5xx) scores pass 0 on every part, rubric included; the judge does not grade it.

Side columns: `platform_error` (1 for such a run; its mean is the error rate), `latency_s` (call or record write to the last turn's end), `turns`, `tool_calls`, `tool_errors`, `credits`, `run_status`.
