# v3

v2 plus #33526 (an Update Record step that writes a relation by name), #33527 (a condition keyed on a
composite field compares the named sub-field) and #33528 (the chat prompt names the current workspace
member). `openai/gpt-6-luna`, 24 cases × 3 reps, each case from the snapshot.

66/72 pass (92%), against 67/72 for v2; median 36 s per run.

- The three fixes hold: `delay-then-task` 3/3, `propagate-owner-to-opportunities` reps 0 and 2,
  `amount-if-else` reps 1 and 2.
- Two runs stalled: the model stream sent nothing after `list_workflow_logic_functions` and the turn timed
  out at 8 minutes with no tokens recorded (`propagate-owner-to-opportunities` rep 1,
  `webhook-upsert-lead` rep 0). The stream-timeout change addresses this.
- `weekly-closing-task-per-deal` rep 1: the agent nested the loop, the task step and the edges inside the
  Find Records step as extra keys; `save_workflow` dropped them and activated a one-step workflow. Fixed
  in #33532.
- `amount-if-else` rep 0: asked whether "me" meant the user or the workflow creator. #33529 now says "me"
  is the current user.
- `closed-won-maps-to-customer` rep 2 and `external-api-needs-credentials` rep 2: rubric misses (did not
  say Closed Won is missing; asked the mapping without saying credentials are needed).
