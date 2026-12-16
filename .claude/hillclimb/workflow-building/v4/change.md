# v4

v3 without #33527, plus #33554 (saving reports a condition whose variable skips the sub-field it names),
#33532 (save_workflow rejects unknown step keys) and the latest #33529 skill commit.
`openai/gpt-6-luna`, the two cases with a condition on a composite field, 3 reps each.

6/6 pass (`amount-if-else` 3/3, `person-email-domain-task` 3/3), against 5/6 for the same cases in v3.

- `amount-if-else` rep 1: the first save keyed the condition on `{{trigger.properties.after.amount}}`
  with sub-field `amountMicros`. `STEP_FILTER_SUB_FIELD_NOT_IN_VARIABLE` was reported, the agent saved
  `{{trigger.properties.after.amount.amountMicros}}`, and both fired runs completed.
- The v3 failure (`amount-if-else` rep 0) was the agent asking who "me" is, not the condition.
