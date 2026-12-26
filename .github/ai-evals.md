# Ask AI evaluations on GitHub Actions

[CI Ask AI Evals](workflows/ci-ai-evals.yaml) runs the approved suite once on
one disposable Linux machine. Two isolated workers share the work. After both
finish, GPT-6.3 Astra grades up to 36 answers in five blind rounds using v4. One complete run can make 180 judge requests in addition to the agent calls. The job summary shows
completed and passed cases, platform errors and reported application tokens.
A green job means scoring completed, even when some answers failed.

## Set up the trusted run

1. Require review for changes to `main`, including workflow, runner, suite,
   dependency and app changes. Create the `ai-evals` environment and restrict
   deployments to the `main` branch only. The workflow accepts only protected
   default `main` in `twentyhq/twenty`. It checks out the triggering commit.
2. Add `AI_EVAL_MODEL_API_KEY` to that environment. Set `AI_EVAL_JUDGE_API_KEY`
   there to use a separate credential for grading. Otherwise both steps use the
   model key. Set provider limits and keep credentials scoped to this environment.
   One attempt can make multiple requests. Include judge usage in the budget.
3. Review the suite, including its SQL checks, on a trusted checkout. Follow
   the [portable runner instructions](../tools/ai-evals/README.md) to build the
   server and run `inspect` privately. Set repository variable
   `AI_EVAL_SUITE_SHA` to the approved `suiteSha` value. Review changes before
   updating this pin.
4. Choose **Actions → CI Ask AI Evals → Run workflow** on `main`. To enable
   the Monday run at 04:17 UTC, set repository variable `AI_EVALS_WEEKLY` to
   `true`. Remove the variable to disable the schedule. Manual runs remain
   available. Environment approval rules apply to both triggers.

## Handling failures

The workflow permits one run at a time and makes no automatic case retries.
The six-hour job limit covers setup, execution and grading. A job timeout ends the run. A recorded case timeout remains a failed case in the score. Long experiments should use the portable runner with private
checkpoint storage.
Preparation, coverage, grading or publication errors fail the job. The failed
step identifies the stage. Evaluation logs, snapshots and answers remain
private on the disposable machine and are deleted at cleanup. There are no
artifacts to resume from. Check provider usage before starting a fresh run.
Use the portable runner on a trusted host for private diagnostics or resume.
