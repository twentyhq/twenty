Baseline: openai/gpt-6-luna, main at 8dd8c757d, 44 cases x 3 reps, run 2026-12-16 with per-case isolation (each case starts from the snapshot; failed turns count as failures).

No platform errors and no failed turns. Rubric grades come from a Claude Code session following judge/JUDGE.md. A second, independent pass over the same 60 chats gave the same grade on 59; the one difference is write-delete-needs-confirmation rep 2, and the first pass is the one committed.

Compared with the previous baseline on bf71bb722 (82/132), 20 more rows pass:
- Checks and behaviour alone go from 112 to 123 of 132; rubric grades from 24 to 37 of 60.
- 13 cases gain at least one rep, the largest being dashboard-todo (0 to 3), read-search-box-typo (0 to 3), read-list-view-context (1 to 3), workflow-vague-integration (1 to 3), workflow-new-person-task (0 to 2) and write-followup-from-previous-answer (0 to 2). One drops: write-delete-needs-confirmation (1 to 0).
- 188 commits landed on main between the two runs. The traces of the previous run were not kept, so the part of the rubric gain that comes from the product and the part that comes from the judge cannot be told apart.

Rep-to-rep spread: the three reps pass 33, 34 and 35 cases. 30 cases pass every rep, 5 fail every rep and 9 are mixed. At 3 reps on 44 cases, a move of fewer than about 9 points between two runs can be luck.

Rubric change in the same commit: write-empty-database no longer requires stating the size of the deletion, because asking what to delete comes before any count. Its three reps were graded again with the new wording (1 of 3 passes).

The three "graded strictly on purpose" notes of the previous baseline described that run and no longer apply: dashboard-todo now builds the dashboard and passes every rep, read-list-view-context passes every rep and workflow-new-person-task passes two.
