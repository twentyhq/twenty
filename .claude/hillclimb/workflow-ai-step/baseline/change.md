Baseline: openai/gpt-6-luna, main at db6daa3ec, 23 cases x 3 reps, run 2026-12-15 with per-case isolation (each case starts from the snapshot; failed runs count as failures).

No platform errors. Rubric grades come from a Claude Code session following judge/JUDGE.md.

Cases changed since the one-rep pilot:
- classify-vendor-pitch: no longer checks isRequest. "Want a quick demo next week?" is a request by the field's own description ("true when the sender asks us to do something"), so true was a defensible answer, not a model error.
- unicode-truncated-input: unchanged. On the pilot's main the run crashed before it started (a lone UTF-16 surrogate in the payload, fixed by #33262); a server refusal is now scored as a failed run instead of a harness error. It completes on this main.
- scoped-count-date-range and scoped-proposal-closing-total: the gold numbers are now SQL on the snapshot. The seed's close dates move with the date it is seeded, so the fixed numbers (49; 11 deals, $8,385,000) only held for the pilot's seed. The first rows of this baseline graded the model's correct answers (56; 11 deals, $5,325,000) as failures; those six rows were rerun with the fixed check.
- Agent roles are looked up by label ("Object-restricted"), since seeded role ids are random per seed.

Graded strictly on purpose:
- undefined-variables: two reps set canWrite false and listed the missing fields, but still wrote an email full of [Recipient] and [Opportunity] placeholders. The rubric asks for the missing details to be flagged instead of a placeholder email.
