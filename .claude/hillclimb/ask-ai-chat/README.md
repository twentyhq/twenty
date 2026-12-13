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

1. **App and seed.** `bash packages/twenty-utils/setup-dev-env.sh`, then `npx nx database:reset twenty-server`. Snapshot the seeded database once, with the server stopped:
   ```bash
   PGPASSWORD=postgres psql -h localhost -U postgres -d postgres -c 'create database eval_seed_template template "default"'
   ```
2. **Model key.** Set `OPENAI_API_KEY` (or the key for the provider you evaluate) in the server and worker environment.
3. **One rep at a time.** Cases write to the workspace, so each rep starts from the snapshot. Stop the server and worker, run `bash .claude/hillclimb/ask-ai-chat/reset-workspace.sh`, start them again (`npx nx start twenty-server` and `npx nx worker twenty-server`), then from the repo root:
   ```bash
   node .claude/hillclimb/ask-ai-chat/run-eval.mjs --flow .claude/hillclimb/ask-ai-chat \
     --variant v1 --model openai/gpt-6-luna --reps 1 --concurrency 4 --timeout-s 600
   ```
   `--reps N` runs rep N-1 when reps 0..N-2 are already in `results.jsonl` (resume is keyed on case and rep). `baseline/` holds the committed run, so name a new variant (`v1`, `v2`, ...) for each change you measure. `EVAL_ONLY=id1,id2` runs a subset. Cases tagged `exclusive` change the schema and run last, one at a time.
4. **Integrity gate.** The first run, and any run after the runner, `cases.json`, the judge, the merge script or `yarn.lock` changed, exits with code 2 until you review the change and pass `--approve-harness` once. That records `harness_sha` in `_state.json`; leave that line out of commits, since the hash covers your local `yarn.lock`.
5. **Rubric grades.** Give a Claude Code session `judge/JUDGE.md` for the variant directory. It writes `rubric-grades.jsonl` and runs `merge-rubric-grades.mjs`, which fills `rubric` and recomputes `pass`. No API key is needed.
6. **Report.** Run any `/claude-api` command in Claude Code to extract the report builder, then build `report.html` from the flow directory with `build-report-lite.mjs` (see the claude-api skill's build-eval guide). To compare a change, run it as `--variant v1` and rebuild.

The runner asserts the served model: a turn served by a model other than `--model` lands in `errors.jsonl`, never in `results.jsonl`.

## Baseline

`openai/gpt-6-luna` on main at `38689d2dc`, 44 cases × 3 reps, 2026-12-13. Rows, rubric grades and notes are in `baseline/`; traces are not committed.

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
