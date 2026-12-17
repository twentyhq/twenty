# Ask AI chat eval

An eval for the Ask AI chat agent (`sendChatMessage` → worker → model + tools), run against a local server with the seeded Apple workspace. It has 61 cases in three sets, described below. Every prompt is synthetic and written against the demo seed; the trace ids in `meta.provenance` are the only link to production. The 2026-12-16 review kept only the cases rated two or three stars. `cases-review.md` lists every case with its expected behaviour and how it is checked, one section per set.

Synthetic cases that exercise each tool the agent can request are a separate regression suite, scored apart: [`ask-ai-chat-coverage`](../ask-ai-chat-coverage/README.md). It uses this runner.

## Case sets

The sets are for reading results, not for scoring: the runner and the report treat every case the same.

| Set | Cases | Where it comes from | What it tests |
|---|---|---|---|
| Original | 26 | The first version of this eval: each case is shaped after a pattern in a sample of production chat traces | One clear request each, across record reads and writes, metadata, views, workflows and help |
| Production patterns | 16 | Request types and product suggested prompts seen in production chats, Dec 2026 | The requests users really send; `prompt-*` cases use a suggested prompt's exact wording |
| Judgment | 19 | Patterns behind poor production chats, Dec 2026; ids start with `judge-` | A judgment call inside a realistic request: act or ask first, which record or mechanism fits, and whether the reply matches what the tools did. Several accept either confirming first or finishing the change, so the rubric decides |

## What it measures

`metrics.md` has the definitions. In short, per case and rep:

- **Pass**: every applicable part below passes.
- **Checks**: deterministic. Numbers in the answer against SQL gold computed on the untouched seed, end-state SQL after the turn (records created, fields set), and forbidden-state SQL (nothing deleted, no duplicate created).
- **Behaviour**: the turn ended the way the case expects: answered, acted, asked a question, proposed an action for approval, or just acknowledged a thank-you. The runner clicks Approve on approval cards, as a user would, in setup messages and wherever going ahead is acceptable (`act`, `act_or_propose`, `any`). Cases that test asking or confirming first keep their cards unanswered.
- **Rubric**: pass/fail from a judge against the case's rubric, for what a check cannot see (did it say the title was not saved, did it ground suggestions in the workspace).

Side columns: latency, tool calls, tool errors, credits, agent turns, approvals, and the outcome label.

## Running it

Setup, the snapshot, the integrity gate, rubric grading and the report are shared by every flow: see [`../README.md`](../README.md). Then, from the repo root:

```bash
node .claude/hillclimb/ask-ai-chat/run-eval.mjs --flow .claude/hillclimb/ask-ai-chat \
  --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 600
```

A turn that fails, does not end before the ceiling, or whose message the server refuses (5xx) is scored with pass 0, outcome `failed`, `timeout` or `server_error`, and `platform_error` 1. A 5xx while sending an earlier turn of the case is a harness error, in `errors.jsonl`.

## Latest run

2026-12-17, `openai/gpt-6-luna@medium` on main at `8dd8c757d2e`, all 61 cases × 2 reps, the runner approving cards as described above, rubric graded. Rows are not committed.

| Set | Pass | Cases passing both reps / one / neither |
|---|---|---|
| Original | 41/52 | 19 / 3 / 4 |
| Production patterns | 27/32 | 12 / 3 / 1 |
| Judgment | 17/38 | 8 / 1 / 10 |
| **All** | **85/122 (69.7%)** | 39 / 7 / 15 |

No platform or harness errors. The `judge-merge-stages-order` check was fixed after this run (Screening can only be deactivated, not removed), so its two rows were graded with the old check.

## Baseline

`openai/gpt-6-luna` on main at `bf71bb722`, 44 cases × 3 reps, 2026-12-14, with per-case isolation. Rows, rubric grades and notes are in `baseline/`; traces are not committed. 18 of these 44 cases were removed in the 2026-12-16 review; the figures below are for all 44. The production-pattern and judgment cases have no baseline yet; see the latest run.

**82/132 pass (62.1%).** No platform errors or failed turns.

| Category | Pass |
|---|---|
| Record reads | 25/33 |
| Record writes | 37/51 |
| Metadata | 10/15 |
| Workflows | 4/12 |
| Views | 3/6 |
| Help | 3/9 |
| Dashboards | 0/3 |
| Other (email draft) | 0/3 |

Median latency 16 s (p90 33 s, max 77 s); 14 of 132 turns hit at least one tool error. The run cost about $0.45 in model calls at the prices in `_state.json`; the rubric judge ran on a subscription.

Failing every rep: favoriting a dashboard, building a dashboard or a scheduled workflow (asks instead), an if/else condition that reads a step output without `{{ }}`, a task for each person in the previous answer, a search box typo or bare word, deletion sizes, and generic answers to "what can you do", the mailbox-sync question and the email draft. `baseline/change.md` lists the cases graded strictly on purpose.

## Not covered

File uploads and imports, connected email and calendar, web research, and very long threads. User aborts (most failed production runs) cannot be replayed; latency is reported instead.
