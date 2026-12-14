# Ask AI chat eval

An eval for the Ask AI chat agent (`sendChatMessage` → worker → model + tools), run against a local server with the seeded Apple workspace. Each case is a request shaped after a pattern seen in production chat traces, rewritten against the demo seed: no customer text is in here. `cases-review.md` lists every case with its expected behaviour and how it is checked.

## What it measures

`metrics.md` has the definitions. In short, per case and rep:

- **Pass**: every applicable part below passes.
- **Checks**: deterministic. Numbers in the answer against SQL gold computed on the untouched seed, end-state SQL after the turn (records created, fields set), and forbidden-state SQL (nothing deleted, no duplicate created).
- **Behaviour**: the turn ended the way the case expects: answered, acted, asked a question, or proposed an action for approval. On cases where acting is right, the runner clicks Approve on approval cards as a user would.
- **Rubric**: pass/fail from a judge against the case's rubric, for what a check cannot see (did it say the title was not saved, did it ground suggestions in the workspace).

Side columns: latency, tool calls, tool errors, credits, agent turns, approvals, and the outcome label.

## Running it

Everything runs on your machine; the only paid calls are the model's.

1. **App and seed.** `bash packages/twenty-utils/setup-dev-env.sh`, `npx nx database:reset twenty-server`, then `npx nx build twenty-server` (rebuild after every code change you measure). Stop any running server: the runner starts and restarts its own from `packages/twenty-server/dist` through `app.sh`.
2. **Model key.** Set `OPENAI_API_KEY` (or the key for the provider you evaluate) in the environment you run the runner from; the app inherits it.
3. **Snapshot, once.** On the freshly seeded database, from the repo root:
   ```bash
   node .claude/hillclimb/ask-ai-chat/run-eval.mjs --make-template
   ```
   It deactivates the seed's workflows that start without a person (database-event, cron and webhook triggers), whose background writes would land in the cases' results, and copies the database to `eval_seed_template`.
4. **Run.** From the repo root:
   ```bash
   node .claude/hillclimb/ask-ai-chat/run-eval.mjs --flow .claude/hillclimb/ask-ai-chat \
     --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 600
   ```
   Every case starts from the snapshot, one at a time: the workspace data is restored before each case (about a second), and when a case changed a core row of the workspace (a view, a workflow, a favorite, metadata) the database is restored and the app restarted (about 30 s). Before a case is graded, the runner waits for the worker's queues to drain, so writes a turn queued are in the end state. Resume is keyed on case and rep; because every case starts from the snapshot, rerunning the rows in `errors.jsonl` is safe. `baseline/` holds the committed run, so name a new variant (`v1`, `v2`, ...) for each change you measure. `EVAL_ONLY=id1,id2` runs a subset.
5. **Integrity gate.** The first run, and any run after the runner, `cases.json`, the judge, the merge script or `yarn.lock` changed, exits with code 2 until you review the change and pass `--approve-harness` once. That records `harness_sha` in `_state.json`; leave that line out of commits, since the hash covers your local `yarn.lock`.
6. **Rubric grades.** Give a Claude Code session `judge/JUDGE.md` for the variant directory. It writes `rubric-grades.jsonl` and runs `merge-rubric-grades.mjs`, which fills `rubric` and recomputes `pass`. No API key is needed.
7. **Report.** Run any `/claude-api` command in Claude Code to extract the report builder, then build `report.html` from the flow directory with `build-report-lite.mjs` (see the claude-api skill's build-eval guide). To compare a change, run it as `--variant v1` and rebuild.

A turn that fails or does not end before the ceiling is the agent's result: it is scored with pass 0, outcome `failed` or `timeout`, and `platform_error` 1, whose mean is the error rate. Only harness errors (the server answering 5xx, a reset failing) and a turn served by a model other than `--model` land in `errors.jsonl`, out of the score. A 5xx is never retried, since the turn may already have been queued.

## Baseline

`openai/gpt-6-luna` on main at `38689d2dc`, 44 cases × 3 reps, 2026-12-13. Rows, rubric grades and notes are in `baseline/`; traces are not committed.

This run predates per-case isolation: the cases of a rep shared one workspace, four at a time, and failed turns were left out of the score. Rerun it with the current runner before comparing a variant against it.

**79/120 pass (65.8%) on the 40 cases whose checks held.** Four cases had check bugs found after the run, fixed in this `cases.json`; `baseline/change.md` lists them. They need a rerun before they count.

| Category | Pass |
|---|---|
| Record reads | 30/33 |
| Record writes | 30/45 |
| Metadata | 6/9 |
| Workflows | 7/12 |
| Views | 3/6 |
| Help | 3/9 |
| Dashboards | 0/3 |
| Other (email draft) | 0/3 |

Median latency 16 s (p90 29 s, max 88 s); 30 of 132 turns hit at least one tool error. The run cost about $0.50 in model calls at the prices in `_state.json`; the rubric judge ran on a subscription.

Failing every rep: tasks not linked to the people they are about (`write-task-with-body`, `write-followup-from-previous-answer`), favoriting a dashboard (says it cannot, though `create_navigation_menu_item` can), building a dashboard or a scheduled workflow (asks instead), deletion confirmations that never give a count, and generic answers to "what can you do" and to the email draft.

## Not covered

File uploads and imports, connected email and calendar, web research, and very long threads. User aborts (most failed production runs) cannot be replayed; latency is reported instead.
