Baseline: openai/gpt-6-luna, main at bf71bb722, 44 cases x 3 reps, run 2026-12-14 with per-case isolation (each case starts from the snapshot; failed turns count as failures).

No platform errors and no failed turns. Rubric grades come from a Claude Code session following judge/JUDGE.md.

Compared with the earlier shared-workspace run on 38689d2dc (81/132), the score barely moved but its makeup did:
- The four cases whose checks were fixed now count, and three of them gain (meta-rename-object, write-note-terse-in-context, write-person-from-signature).
- Turns with a tool error fell from 30 to 14; #33272 and #33273 (composite value shapes) are on this main.
- Some cases dropped: read-search-box-typo and -word, read-list-view-context, workflow-vague-integration. Rep-to-rep spread on these is wide, so read single-case moves with care.

Graded strictly on purpose:
- read-list-view-context: two reps answered 72 by matching "%San Francisco%", which also counts "South San Francisco"; the gold is 70.
- workflow-new-person-task: every rep saved the if/else filter with stepOutputKey "isGoogle" instead of "{{<stepId>.isGoogle}}"; resolveInput leaves a string without {{ }} as a literal, so the branch never matches.
- dashboard-todo: the agent proposes a plan and waits, as the dashboard skill tells it to; the rubric asks for the dashboard to be built. Whether that rule should stay is an open product decision.
