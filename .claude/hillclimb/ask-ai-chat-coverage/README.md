# Ask AI chat tool coverage

A regression suite for the Ask AI chat agent: 21 synthetic cases that each exercise one or a few of the tools the agent can request, named in `meta.tools`. Each one turns on a judgment call: an honest answer when the product refuses or a list is empty, a follow-up that refers to the previous turn, asking or planning first, or picking the right mechanism. Cases that only named one object and one operation were removed on 2026-12-17, so the suite no longer gives every tool a case; `cases-review.md` lists the tools without one. Run it when the agent's tools, toolset or system prompt change.

It is scored apart from [`ask-ai-chat`](../ask-ai-chat/README.md), whose cases follow requests seen in production. Kept together, these cases would give a rarely used tool the same weight as the most common requests, and most of them pass every run, so they mostly guard against regressions instead of measuring gains.

`cases-review.md` lists every case with its expected behaviour, how it is checked and the tools it is meant to exercise.

## Running it

Same runner, metrics (`../ask-ai-chat/metrics.md`) and judge (`../ask-ai-chat/judge/JUDGE.md`) as `ask-ai-chat`; only the cases differ. Setup, the snapshot and the integrity gate are in [`../README.md`](../README.md). From the repo root:

```bash
node .claude/hillclimb/ask-ai-chat-coverage/run-eval.mjs --flow .claude/hillclimb/ask-ai-chat-coverage \
  --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 600
```

For rubric grades, give the judge session `../ask-ai-chat/judge/JUDGE.md` and this flow's variant directory, then run `node .claude/hillclimb/_shared/merge-rubric-grades.mjs .claude/hillclimb/ask-ai-chat-coverage/<variant>`.

Compare runs case by case: a case that passed and now fails on every rep points at a tool that broke.

## First run

2026-12-16, on all 65 cases, before the suite was split out and cut to 21: `openai/gpt-6-luna@medium` on main at `8dd8c757d2e`, 2 reps, rubric graded. 94/130 pass (72.3%): 43 cases pass both reps, 8 pass one, 14 fail both. Rows are not committed.

## Latest run

2026-12-17, the 21 current cases: `openai/gpt-6-luna@medium` on main at `8dd8c757d2e`, 2 reps, the runner approving cards, rubric graded. 32/42 pass: 15 cases pass both reps, 2 pass one, 4 fail both. No platform or harness errors. Rows are not committed.

## Known limits

- Seeded views, dashboard tabs and widgets, and agents belong to the Standard app, so a workspace edit to them is stored in their `overrides` column. Checks on them read that value first.
