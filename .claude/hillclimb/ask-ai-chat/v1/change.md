# v1

Only the 3 task-linking cases (`write-company-and-person-address`, `write-task-with-body`,
`write-followup-from-previous-answer`), 3 reps each on `openai/gpt-6-luna`, on a build that includes
#33319 (nested relation writes documented in the record tools). Measures whether agents now link the
tasks they create. Not a full run: the other cases keep their baseline rows.

6/9 pass, up from 3/9 on the same cases in the baseline.

Every remaining failure is a task created without its `taskTarget` link: the body and address shapes
are right in every run. Documenting the child-side link halves the misses but does not remove them.
