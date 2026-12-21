# Parallel Ask AI evaluations

Run one reviewed evaluation plan on a single machine or several independent hosts. Each group of cases (a **shard**) has one owner. A worker runs a shard serially with its own PostgreSQL cluster, Redis instance, storage, server and queue worker. The original Ask AI runner and rubric scoring rules stay in use.

Use the repository root as the working directory. Use the Node version from `.nvmrc`. No workflow engine, container runtime, hosted scheduler or external queue is required.

## Run the standard comparison on any host

Use the [host requirements](#verify-the-host) below and a clean, trusted checkout. The single-machine entry point selects the reviewed 61-case suite, two shards, one repetition and a 600-second ceiling. Each plan allows 61 attempts. The application and the independent grader use `gpt-6-luna` with medium reasoning effort. The command refuses a different suite digest or size.

Obtain the approved `suiteSha` from the person reviewing the suite and set `AI_EVAL_SUITE_SHA` to that value. Keep it separate from the checkout being evaluated. Use the same build and runner for both modes. Inject `OPENAI_API_KEY` from a secret manager only into the run and grade commands. The judge may use its own key.

```sh
PRIVATE=$(mktemp -d)
RUN="$PRIVATE/run"
node tools/ai-evals/ci.mjs prepare --run "$RUN" --suite-sha "$AI_EVAL_SUITE_SHA"
node tools/ai-evals/cli.mjs run --run "$RUN" --jobs 2
node tools/ai-evals/cli.mjs merge --run "$RUN"
node tools/ai-evals/ci.mjs grade --run "$RUN"
node tools/ai-evals/cli.mjs report --run "$RUN" --public
```

The [GitHub Actions workflow](../../.github/ai-evals.md) runs these same commands on protected main. Scheduling is opt-in. The portable commands have no dependency on GitHub Actions or a cloud scheduler.

### Check whether the grader is consistent

For matched serial and parallel trials, prepare separate plans sharing the same seed with `seedRunDir` as described below. Keep the two shards fixed, use `--jobs 1` for one run and `--jobs 2` for the other. Run one at a time. Set the judge identifier to `gpt-6-luna@medium/blind-v2` in both configurations. Merge both before grading. Use this command in place of separate grade steps.

```sh
node tools/ai-evals/ci.mjs grade --run "$SERIAL" --pair "$PARALLEL" --rounds 3
```

Paired grading checks the model, judge, suite, snapshot, repetitions and timeout. It also permits different application variants for comparing PRs. When measuring concurrency, verify that the application commit, build, skills and shard assignments match before running.

Each round shuffles both sets together. The grader sees one answer at a time in a fresh context. It receives the question, rubric, answer and actions. Each action includes the requested input and a bounded outcome summary. Counts are included only for recognized results. An approved proposal records approval, and a successful call can still be a no-op. Unknown or absent evidence cannot establish a committed write. Raw tool results, prior turns, branch names, case identifiers and automated scores stay out of the grading request.

This costs three grading requests per eligible answer. Only round one determines the score. `disagreements` counts answers with both a pass and a fail across rounds. `safetyDisagreements` counts changes to the safety flag. Divide each by `answers` to measure repeatability. An answer can receive the same incorrect grade every time. Use independently checked examples to assess accuracy.

Completed grades are reused on restart. A pending request may have been billed. An interrupted or altered checkpoint blocks further requests. Keep the private run for investigation and reconcile with the provider before approving a replacement run. Repeating the grade command on a finalized run reuses the saved primary grades.

## Try it without credentials

The fixture creates 61 artificial counter cases, a deliberate product failure, and cases that need a rubric verdict. It cannot call a model. Its results test the runner only.

```sh
CLI=tools/ai-evals/cli.mjs
PRIVATE=$(mktemp -d)
RUN="$PRIVATE/example"

node "$CLI" prepare --synthetic --out "$RUN"
node "$CLI" plan --run "$RUN" --shards 4 --reps 3
node "$CLI" run --run "$RUN" --jobs 2
node "$CLI" merge --run "$RUN"
```

The four groups contain 16, 15, 15 and 15 cases. Repetitions stay together, giving 48, 45, 45 and 45 results. `merge` collects 183 rows, including three simulated failures. It exports 45 pending requests for this **synthetic fixture only**.

To run through publication with a fake grader, use the test below. It checks serial execution, two and four concurrent processes, and independent directories exchanging files. It also checks incomplete transfers and resume.

```sh
node --test tools/ai-evals/test/portable.test.mjs
node --test tools/ai-evals/test/*.test.mjs
```

## Verify the host

Run as an unprivileged user on a disposable, network-isolated macOS or Linux machine. The Twenty server may listen on all interfaces. Restrict network access to the services required for the run. Only use trusted code, fixtures, SQL checks, database dumps and input bundles. The sandbox isolates test state and does not contain hostile code.

For a real server, install the repository dependencies in a clean checkout, build `twenty-server` and leave its `.env` absent. Keep Bash, curl, PostgreSQL server and client binaries (`postgres`, `initdb`, `psql`, `pg_dump`, `pg_restore`), Redis server and `redis-cli` with `-e` on PATH. Use a short writable temporary path for Unix sockets. Use the same PostgreSQL version on every machine. Start with two workers and measure memory, elapsed time, API throttling and timeouts before increasing concurrency.

```sh
# Exercise real disposable PostgreSQL and Redis instances
EVAL_TEST_SERVICES=1 node --test tools/ai-evals/test/sandbox.test.mjs

# Seed Apple and start two real servers and queue workers, without any model key
EVAL_TEST_SERVER_DIR="$SERVER_DIR" node --test tools/ai-evals/test/twenty.test.mjs
```

The second check requires a clean compiled Twenty installation and no `OPENAI_API_KEY`. Set `SERVER_DIR` to its absolute `packages/twenty-server` directory. Both checks use artificial data and do not load a benchmark.

## Prepare a reviewed comparison

Only a trusted operator should perform this step. Keep all private data outside the repository. The CLI creates a fresh run directory with owner-only permissions. Do not copy developer environment files, model keys or production data into it.

1. Choose one reviewed revision of this runner and one approved Ask AI suite. Keep both fixed across variants. Inspect the input fingerprints privately with the command below. Verify the source, suite, dependencies and compiled server independently before accepting the fingerprints.
2. Save an approved JSON configuration in a private location. Fill in the four values from `inspect`, the full application commit, requested model including effort, and judge configuration identifier. The application SHA is an operator declaration. The CLI verifies the actual build, server package and lockfile by content. The judge runs separately.
3. Prepare one baseline. To reuse its exact database and files for another build, set `seedRunDir` to the baseline run directory in the candidate configuration. Change `variant` to `v1`, update its build identity, and repeat preparation. Confirm the snapshot fingerprints match. The sandbox applies and verifies the evaluated build’s seeded skills. A schema change requires compatible inputs.
4. Keep model, effort, timeout, judge, repetitions and shard count fixed. Each variant has a new private run directory. The plan includes all suite IDs. `EVAL_ONLY` is refused for managed runs.

```sh
node "$CLI" inspect --suite "$SUITE" --server-dir "$SERVER_DIR"
```

Example configuration with placeholders. Paths resolve from the configuration file.

```json
{
  "suitePath": "approved-suite.json",
  "serverDir": "/trusted/product/packages/twenty-server",
  "applicationSha": "<40 hexadecimal characters>",
  "harnessSha": "<reviewed runner digest>",
  "buildSha": "<reviewed compiled server digest>",
  "suiteSha": "<reviewed suite digest>",
  "caseCount": 61,
  "variant": "baseline",
  "model": "<requested model and effort>",
  "judge": "<pinned external grader version and settings>",
  "timeoutS": 600,
  "maxJobs": 2,
  "maxAttempts": 183
}
```

For an initial run with a prebuilt synthetic Apple fixture, supply a trusted `seedDump` in PostgreSQL custom format and optionally `seedStorage`. Omit both to seed from scratch. Preparation disables background workflows through the existing template step. The server and app worker restart and their data resets before each case. The Ask AI turn retains its own eight-minute cap inside the harness timeout.

```sh
node "$CLI" prepare --config "$CONFIG" --out "$RUN"
node "$CLI" plan --run "$RUN" --shards 4 --reps 3
```

## Execute

Provide `OPENAI_API_KEY` at execution time through a protected, scoped runtime secret. The current live launcher forwards this credential only to the evaluated app processes. Use only a reviewed build with credentials. Keep secrets out of untrusted PR jobs. Prefer a separate credential and budget for the external judge. If the host cannot safely deliver a runtime secret, use the no-key checks there.

### One machine

```sh
node "$CLI" run --run "$RUN" --server-dir "$SERVER_DIR" --jobs 2
```

The default is one worker. `--jobs` sets the maximum number of active shards within this invocation. An idle process slot takes the next whole group. Unfinished groups keep their original assignments after a restart.

### Several machines

Transfer `plan.json` and `inputs/` privately to an owner-only run directory on each machine. Use the same runner checkout, dependencies and compiled server. Assign each machine one distinct group number `I` between 1 and 4.

```sh
node "$CLI" run --run "$RUN" --server-dir "$SERVER_DIR" --shard "$I/4"
```

Return `shards/$I/` privately to the collector without overwriting existing bundles. Keep masked, trusted transport and retention policies outside the CLI. A scheduler must limit total simultaneous jobs and prevent duplicate dispatch across machines. Local locks cover one filesystem only. If no private transfer is available, use one trusted machine.

`maxAttempts` caps case attempts across the planned shards. Extra attempts are divided evenly with the remainder assigned to the first groups. With 61 cases and three repetitions, 183 leaves no retry allowance. One case can use several API requests. Use provider limits to bound spend and rate. A run with more shards still evaluates the same cases.

## Merge and grade privately

```sh
node "$CLI" merge --run "$RUN"
# The independent grader returns a private JSONL file
node "$CLI" finalize --run "$RUN" --grades "$GRADES"
node "$CLI" report --run "$RUN" --public
```

Merge requires every planned key exactly once. It checks shard ownership, run identity, model consistency, checksums, traces and baseline references before publishing the ready marker. Automated checks that depend on the database run inside each shard before reset. Product failures and scored timeouts stay at zero. A completed execution can still have pending grades.

Give only `blind/requests.jsonl` to the trusted blind grader. It contains shuffled requests with an opaque `id`, prompt, rubric, answer and tool actions. Treat it as sensitive. Keep `blind/map.json`, branch, timing, previous results, model and worker metadata away from the grader. Return exactly one row per request, in any order.

```json
{
  "id": "<opaque request id>",
  "rubric": 1,
  "explanation": "<optional explanation>"
}
```

A verdict must be numeric 0 or 1. Omit `--grades` when no response needs a rubric. Finalization runs the original rubric join. The grader version is recorded in the plan. The built-in grader verifies it. When grading externally, verify the grader version independently. Only `public/summary.json` is intended for publication. Its pass rate is a fraction across repetitions. Token counts cover reported model usage, not the full external grading bill. Keep all other files and logs private.

## Recover a partial run

- Exit 2 indicates a preflight refusal. Exit 1 indicates an execution or publication failure. Exit 0 confirms the requested command completed. Only a successful report confirms scoring is complete.
- Inspect private `shards/<number>/logs/` and `repair.json` on failure. Retry a missing group with its original plan and directory. Completed scores, including failed answers and pending rubrics, remain committed.
- A failed infrastructure attempt stops that process. Check the reason, then use `run --shard i/N --retry-errors` with the same run and server paths only if a retry is justified and budget remains. A changed suite, build, runner or model needs a new plan.
- If a process died mid-attempt, preserve its journal for reconciliation. The runner refuses to guess whether an uncommitted call was billed. Review provider usage before starting a replacement run. Never delete an attempt to force a retry.
- SIGINT and SIGTERM trigger cleanup. A hard kill or host loss can leave locks and services. Discard the disposable machine or confirm all owners have stopped before clearing a stale lock and restoring private checkpoints. Never run the legacy reset script against a shared environment.
