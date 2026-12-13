Baseline: openai/gpt-6-luna, main at 38689d2dc, 44 cases x 3 reps, run 2026-12-13.

Four cases had check bugs found after the run; their stored Checks and Pass are wrong and should be read from the rubric and the trace instead:
- meta-onboarding-suggest: forbid check counted the object meta-create-interaction-object created earlier in the run.
- meta-rename-object: check read labelPlural; renaming a standard object is stored in overrides.
- write-note-terse-in-context: check required "pilot" in the body; the agent put it in the title after the body was rejected.
- write-person-from-signature: the seed's active "Create company when adding a new person" workflow re-links the person to a new google.com company seconds later.
The committed cases.json has all four fixed. Excluding them: 79/120 pass (65.8%).
