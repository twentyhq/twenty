# v4

v3 without #33527, plus #33554 (saving reports a condition whose variable skips the sub-field it names),
#33532 (save_workflow rejects unknown step keys) and the latest #33529 skill commit ("me" is the current
user). `openai/gpt-6-luna`, 24 cases × 3 reps, each case from the snapshot.

69/72 pass (96%), against 66/72 for v3; median 39 s per run. No stalled streams this time.

- `amount-if-else` 3/3. In rep 1 the first save keyed the condition on `{{trigger.properties.after.amount}}`
  with sub-field `amountMicros`; `STEP_FILTER_SUB_FIELD_NOT_IN_VARIABLE` was reported and the agent saved
  `{{trigger.properties.after.amount.amountMicros}}`. Both fired runs completed.
- `weekly-closing-task-per-deal` 3/3 (v3 rep 1 nested its steps inside Find Records; #33532).
- All 9 rubric runs pass.
- `weekly-draft-emails` reps 0 and 1 (3/3 in v3, same three mailboxes): asked which mailbox to save the
  drafts in instead of building. `list_connected_accounts` says to ask when several are returned, while
  the workflow skill says to default open details. Two are workspace email groups, one is the user's own.
- `three-way-classification` rep 1: the CODE step read `params.logicFunctionInput.employeeCount`; `main`
  receives `logicFunctionInput` itself, so all 3 runs failed. 3 of the 21 v4 runs with a CODE step made this
  misread (0 in v2 and v3); #33576 rewords the `save_workflow` description.
