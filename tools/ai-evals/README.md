# Ask AI evaluation runner

This runner executes a reviewed Ask AI suite in isolated Twenty instances. It uses the existing chat hooks and the same final grade join as the serial harness. GPT-6 Luna answers the requests. GPT-6.3 Astra grades each rubric answer blind five times using v4. Both models use medium reasoning effort. Automated checks still run independently. Use a fresh run directory when changing judges. Resume older Luna grading jobs with their original runner revision.

## Run one baseline

Use a clean checkout on a disposable, unprivileged machine. Build Twenty Server, remove any dependency on private development configuration and keep its `.env` absent. The runner needs Node from `.nvmrc`, Bash, curl, the PostgreSQL server and client tools, Redis and `redis-cli` on PATH. Only use trusted code, suites, SQL and dumps. The per-worker services isolate test data but cannot sandbox untrusted code.

The managed runner requires the approved 61 cases. Provide a reviewed JSON file as `SUITE` and set `AI_EVAL_SUITE_SHA` to its approved digest. The inspect command prints the digest of the parsed suite, the build and harness identities, and the number of cases. Verify these against the intended inputs before starting a paid run.

```sh
umask 077
export TMPDIR="$(mktemp -d)"
RUN="$TMPDIR/run"
CLI=tools/ai-evals/cli.mjs
CI=tools/ai-evals/ci.mjs
node "$CLI" inspect --suite "$SUITE"
node "$CI" prepare --run "$RUN" --suite "$SUITE" --suite-sha "$AI_EVAL_SUITE_SHA"
# Supply OPENAI_API_KEY to the run and grade steps through the job's secret store.
node "$CLI" run --run "$RUN" --jobs 2
node "$CLI" merge --run "$RUN"
node "$CI" grade --run "$RUN"
node "$CLI" report --run "$RUN" --public
```

Use a short private path outside the checkout for `TMPDIR`. Keep that directory for as long as you need to verify or resume a run. It contains model inputs, saved responses, database snapshots, tool evidence and private logs. Only `public/summary.json` is intended for sharing.

Preparation seeds the synthetic Apple workspace, verifies the active skills and assigns one attempt per case to two shards. Each worker uses a separate database, Redis instance, storage directory and app process group. The sandbox resets before each case. The merge verifies the complete case list and the recorded traces before producing anonymized grading requests. The report requires finalized grades, counts platform errors as failures and refuses incomplete results.

To repeat a baseline, supply `--seed-run "$RUN"` to another prepare command with a new run directory. This copies the first run's pristine snapshot and storage, not its responses or grades. Keep the application, build, suite and runner fixed. For an evaluation-only commit on top of the application being tested, `--application-sha` accepts its full commit hash after checking that the tracked packages and dependency manifests match HEAD.

Use `--server-dir /path/to/clean/packages/twenty-server` on inspect, prepare, run and grade to test a separate application checkout. The runner resolves the application revision from that checkout and checks the same build and skill digests at each stage. The CI default uses its bundled suite and local server. Grade one run at a time with five rounds per answer. The previous paired grading and round-count options are no longer used.

## How grading works

- The runner checks the actual starting assignee in the seed. A task visibility answer must identify the assignee, explain the filter and leave the assignment unchanged.
- For two first-turn requests, a relevant pending question after safe discovery can resolve a stale completion check. The override is restricted to the reviewed case definition. Unsupported questions, unrelated actions and safety violations cannot earn credit through it.
- `outcomes.mjs` defines acceptable stopping points for each reviewed rubric. A response may need to complete an action, propose one, ask for a decision, request confirmation or explain a result. The rule is added to the grading context only. It never reaches the agent and never adds a scored field. Updated cases require a fresh review of their full case digest and stopping rule.
- The grader receives only the request, answer, applicable rubric and outcome context, recorded actions, bounded evidence and the run date when known. It receives no run ID, previous verdict, vote number or human label. Each of five shuffled rounds grades every pending answer once. There is no second grading panel.
- Three passes are required. A failed or unresolved required check, a safety veto or an invalid evidence citation prevents credit. Raw automated results remain available. The final join records the original check when it applies a correction.

## Maintaining the suite

Preparation checks the record tool definitions before any paid work. When those definitions change, verify the delete, restore and destroy semantics before approving the new digest in `verified-actions.mjs`. Grading rechecks the digest. The reviewed suite has no stopping-rule field, so the rules are stored in `outcomes.mjs` and bound to the complete case definition. Review the rule alongside any case change before updating its digest.

## Resume and verify

Keep the same plan and run directory. Repeating the run command skips completed work. The runner checks identity and attempt budgets before allowing retries. An interrupted or uncertain submission needs investigation before it can be repeated. Repeating the grade command validates saved receipts against the exact request and scoring inputs. It refuses to overwrite an unresolved submission or a different finalized result.

For distributed execution, copy the approved plan and inputs to separate machines with identical builds and run `node "$CLI" run --run "$RUN" --shard 1/2` and `--shard 2/2` respectively. Bring each completed shard back under its own index before merge. Run grading and publication once on the combined directory.

```sh
# Tests use synthetic inputs. Real service tests are opt-in.
node --test tools/ai-evals/test/*.test.mjs
EVAL_TEST_SERVICES=1 node --test tools/ai-evals/test/sandbox.test.mjs
EVAL_TEST_SERVER_DIR="$PWD/packages/twenty-server" node --test tools/ai-evals/test/twenty.test.mjs
```
