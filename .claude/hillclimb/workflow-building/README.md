# Workflow building eval

An eval for building workflows from chat: each case asks the Ask AI agent for a workflow, then the runner **fires it and checks what it did**. Most workflow failures seen in production are workflows that save without error and never do their job (a condition compared as literal text, a step reading a variable that does not exist, an iterator that never runs), so checking the saved structure alone would miss them.

A case runs in four steps:

1. **Build.** The chat turn (and any `prior_turns`) runs as in the Ask AI chat eval; approvals are clicked only where acting is right.
2. **Find.** The runner finds the workflow the turn created (or the one the case names) and its active version, else its newest draft.
3. **Fire.** The case's `events` run in order: `{create, data}` and `{update, id, data}` write records over GraphQL, which is what fires a database-event trigger; `{run: {payload}}` runs the version directly, for manual, scheduled and webhook triggers. The runner waits for the queues to drain after each.
4. **Grade.** Structure, runs and end state, as `metrics.md` says.

Cases are shaped after workflow-building requests and their failures in production traces, rewritten against the Apple seed. They cover record-created and record-updated triggers, conditions on the trigger record, lookups of related records, if/else branching (two and three ways), loops over records, dates computed from fields, scheduled and manual bulk triggers, webhooks, AI steps, delays, editing an existing workflow, test-running before activating, and two requests where asking is right (a stage that does not exist under that name, an external API without credentials).

## Running it

Setup, the snapshot, the integrity gate, rubric grading and the reports are shared by every flow: see [`../README.md`](../README.md). Then, from the repo root:

```bash
node .claude/hillclimb/workflow-building/run-eval.mjs --flow .claude/hillclimb/workflow-building \
  --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 900
```

Every case builds a workflow, so every case restores the database and restarts the app.

## Not covered

Code steps run only where the logic-function driver is local, and email steps need a live mailbox, so cases with those steps check structure only. HTTP steps cannot reach localhost. Form steps wait for a person and are not fired.
