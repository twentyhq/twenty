# v2

`main` at `55b8be0aa5b` plus five unmerged branches: the filter operand check (#33443), the code step
syntax check (#33444), the find-records filter field and operand checks (#33449), field names in record
and workflow tools (#33524), and the workflow-building skill commits (defaults over questions, explicit
bulk changes built without asking). `openai/gpt-6-luna`, 24 cases × 3 reps, each case from the snapshot.

67/72 pass (93%), up from 57/72 (v1) and 50/72 (baseline); median 35 s per run; no turn errors.

- Fixed since v1: `webhook-upsert-lead` (3/3), `daily-overdue-tasks`, `date-from-record-field`,
  `stage-change-owner-task`, `loop-over-related-people`.
- `propagate-owner-to-opportunities` reps 0 and 2: an Update Record step that writes `owner: { id }` with
  `fieldsToUpdate: ['owner']` fails at run time with "No fields to update". Fixed in #33526.
- `amount-if-else` rep 1: an if/else condition keyed on the CURRENCY field, with sub-field `amountMicros`,
  compared the whole object. Fixed in #33527.
- `delay-then-task` rep 0: the prompt named the requester by userWorkspace id, so the agent could not
  resolve "me" and asked. Fixed in #33528.
- `closed-won-maps-to-customer` rep 1: built on Customer but never said there is no Closed Won stage.
- Tool errors rose from 42 to 55, mostly save-time validation the agent then fixed.
