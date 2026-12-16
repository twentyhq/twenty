# Ask AI chat eval

An eval for the Ask AI chat agent (`sendChatMessage` → worker → model + tools), run against a local server with the seeded Apple workspace. Each case is a request shaped after a pattern seen in production chat traces, rewritten against the demo seed. `cases-review.md` lists every case with its expected behaviour and how it is checked.

## What it measures

`metrics.md` has the definitions. In short, per case and rep:

- **Pass**: every applicable part below passes.
- **Checks**: deterministic. Numbers in the answer against SQL gold computed on the untouched seed, end-state SQL after the turn (records created, fields set), and forbidden-state SQL (nothing deleted, no duplicate created).
- **Behaviour**: the turn ended the way the case expects: answered, acted, asked a question, or proposed an action for approval. On cases where acting is right, the runner clicks Approve on approval cards as a user would.
- **Rubric**: pass/fail from a judge against the case's rubric, for what a check cannot see (did it say the title was not saved, did it ground suggestions in the workspace).

Side columns: latency, tool calls, tool errors, credits, agent turns, approvals, and the outcome label.

## Running it

Setup, the snapshot, the integrity gate, rubric grading and the report are shared by every flow: see [`../README.md`](../README.md). Then, from the repo root:

```bash
node .claude/hillclimb/ask-ai-chat/run-eval.mjs --flow .claude/hillclimb/ask-ai-chat \
  --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 600
```

A turn that fails, does not end before the ceiling, or whose message the server refuses (5xx) is scored with pass 0, outcome `failed`, `timeout` or `server_error`, and `platform_error` 1. A 5xx while sending an earlier turn of the case is a harness error, in `errors.jsonl`.

## Baseline

`openai/gpt-6-luna` on main at `8dd8c757d`, 44 cases × 3 reps, 2026-12-16, with per-case isolation. Rows, rubric grades and notes are in `baseline/`; traces are not committed.

**102/132 pass (77.3%).** No platform errors or failed turns.

| Category | Pass |
|---|---|
| Record reads | 31/33 |
| Record writes | 42/51 |
| Metadata | 11/15 |
| Workflows | 8/12 |
| Views | 3/6 |
| Help | 4/9 |
| Dashboards | 3/3 |
| Other (email draft) | 0/3 |

Median latency 15 s (p90 30 s, max 106 s); 14 of 132 turns hit at least one tool error. The run cost about $0.46 in model calls at the prices in `_state.json`; the rubric judge ran on a subscription.

Failing every rep: favoriting a dashboard, the scheduled weekly follow-up workflow, deleting two companies with everything attached to them, "what can you do" and the email draft. `baseline/change.md` compares this run with the previous baseline.

## Not covered

File uploads and imports, connected email and calendar, web research, and very long threads. User aborts (most failed production runs) cannot be replayed; latency is reported instead.
