# v1

`main` at `79d782b8589` plus four unmerged branches: the filter operand check (#33443), the code step
compile check (#33444), the find-records filter field check (#33449, before its operand check) and the
first workflow-building skill commit (use defaults for the test record, read related records itself).
`openai/gpt-6-luna`, 24 cases × 3 reps, each case from the snapshot.

57/72 pass (79%), up from 50/72; median 46 s per run; no turn errors.

- Fixed in every run: `opp-created-task`, `lookup-company-employees-note`, `edit-existing-workflow`,
  `loop-over-related-people`, `weekly-closing-task-per-deal`.
- Still failing every run: `webhook-upsert-lead` (an `IS` filter on an emails field; the find-records
  operand check added to #33449 after this run rejects it at save) and `propagate-owner-to-opportunities`
  (asks before a bulk change the request spells out; the skill rule for it is not in this build).
- Tool errors rose from 24 to 43, mostly save-time validation the agent then fixed.
- `closed-won-maps-to-customer` rep 2 asked one question that explained the Customer mapping, which its
  rubric allows, but its checks require a built workflow, so the case cannot pass an ask.
