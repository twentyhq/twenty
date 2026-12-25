# Metrics

- **Pass** (headline): every applicable part passes: Checks (if the case has any), Behaviour, and Rubric (if the case has one). Empty until the rubric grades are merged for cases with a rubric.
- **Checks**: deterministic. Numbers in the answer match SQL gold computed on the untouched seed (counts exact, amounts within 2%), required phrases present, end-state SQL true after the turn, forbidden-state SQL false. Empty when the case has none.
- **Behaviour**: the turn ended the way the case expects (answered / acted / asked / proposed for approval / acknowledged; see `expect_mode` in cases.json). The runner clicks Approve on approval cards, as a user would, in setup turns and in cases where going ahead is acceptable (`act`, `act_or_propose`, `any`), up to 10 per turn; `approvals` counts the clicks in the scored turn.
- **Rubric**: pass/fail from the subscription-session judge (judge/JUDGE.md) against the case's rubric. Empty when the case has none.

A turn that failed or did not end before the ceiling scores pass 0 on every part, rubric included; the judge does not grade it.

Side columns: `platform_error` (1 when the turn failed, timed out or was refused with a 5xx; its mean is the error rate), `latency_s` (send to turn end, approvals included), `tool_calls`, `tool_errors` (tool parts that errored or returned success:false), `credits` (Twenty credits billed), `turns` (agent turns in the scored exchange), `approvals`, and `outcome` (asked / proposed / acted / answered / reacted / no_text / failed / timeout / server_error).
