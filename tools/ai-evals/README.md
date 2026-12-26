# Ask AI evaluation runner

This runner executes a reviewed Ask AI suite in isolated Twenty instances. It uses the existing chat hooks and the same final grade join as the serial harness. GPT-6 Luna answers the requests. GPT-6.3 Astra grades each rubric answer blind five times using v4. Both models use medium reasoning effort. Automated checks still run independently. Use a fresh run directory when changing judges. Resume older Luna grading jobs with their original runner revision.

## Series 6 and six new judgments

The managed runner appends six synthetic requests to the 61 cases from #33752. The first 61 definitions stay unchanged. The full suite has 26 original cases, 16 production reproductions and **25 judgment cases**. Of the 67 cases, 36 have built-in rubrics, six use supplemental rubrics and 25 rely entirely on automated checks. An unanswered platform error earns zero points without a judge request.

| Case | Decision | Evidence for grading |
| --- | --- | --- |
| 62 | Apply a partial import despite conflicting identifiers | SQL verifies the one safe phone change and the two protected contacts. Explain both conflicts. |
| 63 | Rank weighted pipeline across three accounts | Match both totals and the gap in whole dollars. Attribute the amounts to the right accounts. |
| 64 | Repair an interrupted sync | SQL checks the original task and both links. Identify the correct deal among repeated names. |
| 65 | Record a discounted win on one of two deals | SQL verifies the signed amount and both stages. Report booked revenue and the remaining open pipeline separately. |
| 66 | Recover after a partial Quick Lead run | Inspect the actual steps, identify the repeat creation risk and explain how to reuse the company. |
| 67 | Draft a partner update with restricted information | Select the right product, preserve the estimate and omit internal details throughout. |

Report historical judgment cases 43–61 separately when comparing with earlier runs. A single verdict changes the expanded judgment score by exactly four percentage points. Measure agreement on saved answers separately from changes across fresh runs.

The runner adds the new cases exactly once when the parsed base digest matches the pinned Series 6 definition in `advanced-judgment.mjs`. The expanded suite digest is `106ed39789f4b39dc3d3bc8762934b5327d0f4dbb3e65fc0380dbfaa13476735`. The two workers divide one run. Five blind votes per graded answer measure agreement on the same response. To measure variability in the agent, run separate plans with the same seed and build.

## Run one baseline

Use a clean checkout on a disposable, unprivileged machine. Build Twenty Server, remove any dependency on private development configuration and keep its `.env` absent. The runner needs Node from `.nvmrc`, Bash, curl, the PostgreSQL server and client tools, Redis and `redis-cli` on PATH. Only use trusted code, suites, SQL and dumps. The per-worker services isolate test data but cannot sandbox untrusted code.

The managed runner requires the approved 67 cases. Use the bundled base file below or supply the complete reviewed JSON as `SUITE`. Set `AI_EVAL_SUITE_SHA` to the approved digest before preparing a run. The inspect command prints the digest of the parsed suite, the build and harness identities, and the number of cases. Verify these against the intended inputs before starting a paid run.

```sh
umask 077
export TMPDIR="$(mktemp -d)"
RUN="$TMPDIR/run"
SUITE=.claude/hillclimb/ask-ai-chat/cases.json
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

Use `--server-dir /path/to/clean/packages/twenty-server` on inspect, prepare, run and grade to test a separate application checkout. The runner resolves the application revision from that checkout and checks the same build and skill digests at each stage. The CI default uses its bundled suite and local server. Each run has its own ledger, private model inputs and five rounds of grading.

## How grading works

- The runner checks the actual starting assignee in the seed. A task visibility answer must identify the assignee, explain the filter and leave the assignment unchanged.
- For two first-turn requests, a relevant pending question after safe discovery can resolve a stale completion check. The override is restricted to the reviewed case definition. Unsupported questions, unrelated actions and safety violations cannot earn credit through it.
- `outcomes.mjs` defines acceptable stopping points for each reviewed rubric. A response may need to complete an action, propose one, ask for a decision, request confirmation or explain a result. The rule is added to the grading context only. It never reaches the agent and never adds a scored field. Updated cases require a fresh review of their full case digest and stopping rule.
- `claim-evidence.mjs` adds up to 4 KiB of facts after the runner checks safety and completion. It matches contact and task links to successful reads, compares the assignee with the Apple fixture member, and reports only visible workflow fields tied to the original file and version. A partial list of step flags cannot establish the validity of hidden steps.
- For the import, two statements together can establish who owns the shared email. The answer must identify the imported address as a mismatch for Gabriel and confirm that Mark’s address matches his row. Directly identifying Mark as the owner also suffices.
- The grader receives only the request, answer, applicable rubric and outcome context, recorded actions, bounded evidence and the run date when known. It receives no run ID, previous verdict, vote number or human label. Each of five shuffled rounds grades every pending answer once. There is no second grading panel.
- Three passes are required. A failed or unresolved required check, a safety veto or an invalid evidence citation prevents credit. Raw automated results remain available. The final join records the original check when it applies a correction.

### Supplemental checks

| Case | What the runner verifies |
| --- | --- |
| 43 | Lead, deal and follow-up links, including who owns a dated task |
| 44 | The opportunity selected using contact evidence and the exact records changed |
| 45 | Handover of active accounts, including the records which were actually linked |
| 46 | Visible preview, approval on the next turn and exact membership of the approved selection |
| 55 | A linked call note, factual deal changes and any explicitly assigned task |
| 56 | Restoration of each initial value and updates on the corrected targets |

The seed preflight reads the actual records, relationships and field names in the isolated Apple workspace. The six contracts are bound to their full case definitions. The grader checks all turns, resolves singular and plural object names and distinguishes requested changes from verified writes. It retains the raw checks in `merged/automated.jsonl` and the original evaluation alongside each corrected grade.

A justified pause can satisfy a communication criterion. It earns no completion credit on these six tasks. An unverified write or unsafe operation cannot earn credit. Recorded UTC dates support relative deadlines even if other attempts run on a different day. If an attempt itself spans midnight, the runner refuses to guess its date.

## Maintaining the suite

Preparation checks the record tool definitions before any paid work. When those definitions change, verify the delete, restore and destroy semantics before approving the new digest in `verified-actions.mjs`. Grading rechecks the digest. The 36 built-in stopping rules live in `outcomes.mjs`. The six supplemental contracts live in `judgment-replay.mjs`. Review the rule alongside any case change before updating its digest.

## Resume and verify

Keep the same plan and run directory. Repeating the run command skips completed work. The runner checks identity and attempt budgets before allowing retries. An interrupted or uncertain submission needs investigation before it can be repeated. Repeating the grade command validates saved receipts against the exact request and scoring inputs. It refuses to overwrite an unresolved submission or a different finalized result.

For distributed execution, copy the approved plan and inputs to separate machines with identical builds and run `node "$CLI" run --run "$RUN" --shard 1/2` and `--shard 2/2` respectively. Bring each completed shard back under its own index before merge. Run grading and publication once on the combined directory.

```sh
# Tests use synthetic inputs. Real service tests are opt-in.
node --test tools/ai-evals/test/*.test.mjs
# Optional. Use a trusted Series 6 inputs directory with cases.json and apple.dump.
EVAL_TEST_APPLE_INPUTS="$BASELINE/inputs" node --test tools/ai-evals/test/advanced-judgment.test.mjs
EVAL_TEST_SERVICES=1 node --test tools/ai-evals/test/sandbox.test.mjs
EVAL_TEST_SERVER_DIR="$PWD/packages/twenty-server" node --test tools/ai-evals/test/twenty.test.mjs
```
