# Workflow AI step eval

An eval for a workflow's AI step (`AI_AGENT` node): each case builds a one-step workflow (manual trigger → AI step) with the case's instructions, prompt, response format and scope, or with an agent made for the case, runs it through `runCoreWorkflowVersion` with the case's payload, and reads the step's result, tool calls and usage back from the run. Cases cover classifying, extracting, matching, drafting and summarising from a payload, reading and writing CRM data with a scope, agent steps, and payloads that are broken in the ways production payloads are (a restricted-field placeholder, `undefined` variables, a cut-off emoji).

## What it measures

`metrics.md` has the definitions. In short, per case and rep:

- **Pass**: Checks pass, and the Rubric passes when the case has one.
- **Checks**: deterministic. The run completes; JSON fields hold the gold values (numbers computed on the untouched snapshot where the seed makes them vary); text matches a pattern; end-state SQL after the run.
- **Rubric**: pass/fail from a judge, for what a check cannot see (no placeholders in a drafted email, no invented facts).

Side columns: platform errors, latency, tool calls, tool errors, the step's logged cost.

## Running it

Setup, the snapshot, the integrity gate, rubric grading and the report are shared by every flow: see [`../README.md`](../README.md). Then, from the repo root:

```bash
node .claude/hillclimb/workflow-ai-step/run-eval.mjs --flow .claude/hillclimb/workflow-ai-step \
  --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 600
```

Every case creates a workflow, so every case restores the database and restarts the app: a full pass of 69 runs takes about 45 minutes. A run that fails, does not finish before the ceiling, or that the server refuses to start (5xx) is scored with pass 0 and `platform_error` 1; a 5xx while building the workflow is a harness error, in `errors.jsonl`.

## Baseline

`openai/gpt-6-luna` on main at `db6daa3ec`, 23 cases × 3 reps, 2026-12-15. Rows, rubric grades and notes are in `baseline/`; traces are not committed.

**67/69 pass (97.1%).** No platform errors.

| Category | Pass |
|---|---|
| Classify | 9/9 |
| Extract | 9/9 |
| Match | 6/6 |
| Robustness | 10/12 |
| Draft | 3/3 |
| Summarise | 6/6 |
| CRM read (scoped) | 12/12 |
| CRM write (scoped) | 3/3 |
| Agent step | 9/9 |

Median latency 11 s (p90 22 s, max 27 s); 2 of 69 runs hit a tool error and recovered. The run cost about $0.43 in model calls at the prices in `_state.json` ($0.52 by the steps' own cost log).

The only failure: with every payload variable `undefined`, the step sets `canWrite: false` but still writes an email full of `[Recipient]` placeholders (2 of 3 reps). Near the ceiling on Luna, this flow mostly guards against regressions; harder cases are worth adding as production failures show up.

## Not covered

Steps with file inputs, steps inside multi-step workflows (variables from earlier steps), iterators, and retries.
