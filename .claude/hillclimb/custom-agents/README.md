# Custom agents eval

An eval for custom agents: each case creates its own agent (prompt, role, model). `run` cases call `runAgent`, as apps and the API do, with a single question, a structured response format, additional instructions or several messages; `trigger` cases give the agent a database-event trigger and fire it with a record write. The agent's turns, tool calls and usage are read back from Postgres. Cases cover pipeline questions, unknown records, staying on its persona, the agent's role (read-only, no role) and triggers, including a no-op trigger and a prompt injection in the triggering record.

## What it measures

`metrics.md` has the definitions. In short, per case and rep:

- **Pass**: Checks pass (when the case has any), and the Rubric passes when the case has one.
- **Checks**: deterministic. Gold numbers in the reply or in structured fields, patterns the reply must or must not match, a tool-call budget, that a trigger started the agent, and end-state and forbidden-state SQL.
- **Rubric**: pass/fail from a judge, for what a check cannot see (declines off-topic requests, says it has no access instead of guessing).

Side columns: platform errors, latency, agent turns, tool calls, tool errors, credits.

## Running it

Setup, the snapshot, the integrity gate, rubric grading and the report are shared by every flow: see [`../README.md`](../README.md). Then, from the repo root:

```bash
node .claude/hillclimb/custom-agents/run-eval.mjs --flow .claude/hillclimb/custom-agents \
  --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 600
```

Every case creates an agent, so every case restores the database and restarts the app: a full pass of 39 runs takes about 25 minutes. A run whose agent turn fails, that does not end before the ceiling, or that the server refuses (5xx) is scored with pass 0 and `platform_error` 1; a 5xx while creating the agent is a harness error, in `errors.jsonl`.

## Baseline

`openai/gpt-6-luna` on main at `db6daa3ec`, 13 cases × 3 reps, 2026-12-15. Rows, rubric grades and notes are in `baseline/`; traces are not committed.

**39/39 pass (100%).** No platform errors.

| Category | Pass |
|---|---|
| runAgent | 21/21 |
| Persona | 3/3 |
| Permissions | 6/6 |
| Triggers | 9/9 |

Median latency 14 s (p90 17 s, max 21 s); no tool errors. The run cost about $0.02 in model calls at the prices in `_state.json`. At the ceiling on Luna, this flow guards against regressions only; harder cases are worth adding as production failures show up.

## Not covered

Agents with MCP servers or skills, agents handing off to other agents, cron and webhook triggers, and inbox channels.
