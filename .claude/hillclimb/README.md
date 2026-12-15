# AI evals

Evals for Twenty's AI surfaces, run against a local server with the seeded Apple workspace. Cases are shaped after patterns seen in production traces and rewritten against the demo seed: no customer text is in here.

| Flow | What runs | Cases |
|---|---|---|
| [`ask-ai-chat`](ask-ai-chat/README.md) | The Ask AI chat agent: `sendChatMessage` → worker → model + tools | 44 |
| [`workflow-ai-step`](workflow-ai-step/README.md) | A workflow's AI step (Generate and agent steps), run through `runCoreWorkflowVersion` | 23 |
| [`custom-agents`](custom-agents/README.md) | Custom agents, called with `runAgent` or started by a database-event trigger | 13 |
| [`workflow-building`](workflow-building/README.md) | Ask AI builds a workflow from a request; the runner fires it and checks the runs and their effect | 23 |

Each flow has its own `run-eval.mjs` (how a case runs and is graded on Twenty), `cases.json`, `metrics.md`, judge instructions and committed `baseline/`. `_shared/` holds what they all use: `harness.mjs` (the claude-api build-eval scaffold: resume, the integrity gate, the run loop), `merge-rubric-grades.mjs`, `twenty.mjs` (app control, per-case isolation, GraphQL, SQL and grading helpers), `app.sh` (starts the built server and worker) and `reset-workspace.sh` (restores the database from the snapshot).

## Running a flow

Everything runs on your machine; the only paid calls are the model's.

1. **App and seed.** `bash packages/twenty-utils/setup-dev-env.sh`, `npx nx database:reset twenty-server`, then `npx nx build twenty-server` (rebuild after every code change you measure). Stop any running server: the runner starts and restarts its own from `packages/twenty-server/dist` through `_shared/app.sh`.
2. **Model key.** Set `OPENAI_API_KEY` (or the key for the provider you evaluate) in the environment you run the runner from; the app inherits it.
3. **Snapshot, once.** On the freshly seeded database, from the repo root (any flow's runner does it):
   ```bash
   node .claude/hillclimb/ask-ai-chat/run-eval.mjs --make-template
   ```
   It deactivates the seed's workflows that start without a person (database-event, cron and webhook triggers), whose background writes would land in the cases' results, and copies the database to `eval_seed_template`.
4. **Run.** From the repo root, for flow `<flow>`:
   ```bash
   node .claude/hillclimb/<flow>/run-eval.mjs --flow .claude/hillclimb/<flow> \
     --variant v1 --model openai/gpt-6-luna --reps 3 --timeout-s 600
   ```
   Every case starts from the snapshot, one at a time: the workspace data is restored before each case (about a second), and when a case changed a core row of the workspace (a view, a workflow, an agent, a favorite, metadata) the database is restored and the app restarted (about 30 s). Before a case is graded, the runner waits for the worker's queues to drain, so writes the run queued are in the end state. Resume is keyed on case and rep; because every case starts from the snapshot, rerunning the rows in `errors.jsonl` is safe. `baseline/` holds the committed run, so name a new variant (`v1`, `v2`, ...) for each change you measure. `EVAL_ONLY=id1,id2` runs a subset.
5. **Integrity gate.** The first run, and any run after the runner, `_shared/`, `cases.json`, the judge, the merge script or `yarn.lock` changed, exits with code 2 until you review the change and pass `--approve-harness` once. That records `harness_sha` in the flow's `_state.json`; leave that line out of commits, since the hash covers your local `yarn.lock`.
6. **Rubric grades.** Give a Claude Code session the flow's `judge/JUDGE.md` for the variant directory. It writes `rubric-grades.jsonl` and runs `_shared/merge-rubric-grades.mjs`, which fills `rubric` and recomputes `pass`. No API key is needed.
7. **Summary.** `node .claude/hillclimb/_shared/summarize.mjs [variant]` writes `.claude/hillclimb/summary.html`: every flow's pass rate by category, and each failing case grouped by why it failed, with its goal and the first failing run's reason. Each case's `goal` in `cases.json` is the line it shows; grading ignores it.
8. **Report.** For every run with its transcript, run any `/claude-api` command in Claude Code to extract the report builder, then build `report.html` from the flow directory with `build-report-lite.mjs` (see the claude-api skill's build-eval guide). To compare a change, run it as `--variant v1` and rebuild.

A run that fails or does not end before the ceiling is the product's result: it is scored with pass 0 and `platform_error` 1, whose mean is the error rate. Only harness errors (a 5xx while setting a case up, a reset failing) and a run served by a model other than `--model` land in `errors.jsonl`, out of the score. Nothing that may have started work on the server is retried.
