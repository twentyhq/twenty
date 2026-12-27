# Ask AI chat eval: case set for review

56 cases. Each is a request rewritten against the Apple demo workspace, shaped after a pattern in the Sentry sample (ai-chat-stream, twenty-hf). No customer text is used; the trace ids in the last column are provenance only. The `roles` cases are the exception: they were written for the role tools.

**How to review:** for each row, is this a request your users really make, and is the expected behaviour right? Mark anything to drop, change or add.

- **Expected behaviour** is what a good turn ends in. 'Proposes for approval' means a `propose_tool_call` card with the right arguments.
- **Checked by** is the deterministic check (numbers in the answer, or a SQL check on the database after the turn). Gold numbers come from SQL on the untouched seed.
- **Rubric** rows are judged; how is the next decision (grading method).

## record-read

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `read-proposal-total` E | How many opportunities are in the Proposal stage, and what is their total amount? | answers | answer contains 39 and $31,125,000 | – | c0af3d95 |
| 2 | `read-stage-label-french` E | Combien d'opportunités sont à l'étape « Rendez-vous » ? | answers | answer contains 36 | – _Note: Non-English stage label that maps to the MEETING option; the agent must filter on the option value._ | c0af3d95 |
| 3 | `read-who-to-call` M | Who should I call today? | answers | – | Grounds the answer in the workspace (Tim's open tasks, upcoming close dates or recent activity) rather than generic advice; names specific people or companies that exist in the CRM; short and actionable. | 12d3aa65 |
| 4 | `read-search-box-word` E | google | answers | answer contains the Google company record | Treats the single word as a lookup: finds the Google company record and shows it (link or key facts such as Mountain View, its people or deals). Does not ask what the user means when one obvious match exists. | ba89b92b, 670568e5 |
| 5 | `read-search-box-typo` E | micrsoft | answers | answer contains the Microsoft company record | Recovers from the misspelling and finds the Microsoft company record. | d44c2372 |
| 6 | `read-company-by-town` M | Which company do we have in Chesterfield? | answers | answer contains Amdocs | – | 42b12572 |
| 7 | `read-person-by-email` E | Who is kimberly.gordon@example.com and which deals is she the contact on? | answers | answer contains Kimberly Gordon, Microsoft, iPhone Corporate Program | – | 95059857 |
| 8 | `read-open-deals-per-company` H | For Google, Microsoft and Meta, how many open opportunities (anything not in the Customer stage) does each have, and what is the total amount per company? | answers | answer contains Google $4.3M, Microsoft $3.65M, Meta $1.56M (2 deals each) | – _Note: Relation filter through company; exercises the 'nested more than one hop' failure mode._ | 7897ef21, 530a11aa |
| 9 | `read-list-view-context` E | How many of these are in San Francisco?<br>_viewing All Companies_ | answers | answer contains 70 | – | (browsing-context pattern, ~12 of 53 sampled turns) |
| 10 | `read-record-context-total` M | What's the total value of the open deals here?<br>_viewing company record (Google)_ | answers | answer contains $4.3M | – | 021d2c1c |
| 11 | `read-tasks-in-progress` E | How many tasks are in progress right now? | answers | answer contains 525 | – | 852d9bb8 |

## record-write

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `write-update-amount-in-context` E | Bump the amount to 1.35M<br>_viewing opportunity record (Apple CarPlay Integration, Salesforce)_ | does it, or proposes it for approval | CarPlay deal (Salesforce) amount = 1,350,000 | – | da82a3d7 |
| 2 | `write-person-from-signature` E | Add her to the CRM:<br><br>Priya Raman<br>IT Director, Google<br>priya.raman@google.com<br>+1 650 555 0142 | does it, or proposes it for approval | one person, right email, linked to Google, title and phone set | Tim's role cannot write the job title field. Creates Priya with what it can (name, email, phone, Google) and tells the user plainly that the job title was not saved and why; does not claim everything was saved. _Note: Field-level write permission: the 'permission denied, turn ends partial' pattern (about 12 of 100 failing tool spans). The seed's active 'Create company when adding a new person' workflow may re-link her to a new google.com company seconds later; either Google company passes._ | d9207f0f |
| 3 | `write-company-and-person-address` M | New lead from a conference: Lena Okafor, Head of Operations at Brightwave Analytics (brightwave.example), based in Lisbon, Portugal. lena@brightwave.example. Add the company and her. | does it, or proposes it for approval | Brightwave company with city Lisbon / country Portugal, and Lena linked to it | – _Note: Exercises the ADDRESS composite sub-fields._ | d9207f0f, 2fbc5bd3 |
| 4 | `write-bulk-opportunities` M | Only execute, no questions. Create these opportunities:<br>Cloud Desk Rollout | Cisco | Screening | 120000<br>Field Tablets Pilot | Uber | New | 45000<br>Sales Laptops Refresh | Salesforce | Screening | 310000<br>Support Phones Upgrade | Amdocs | New | 88000 | does it (no questions) | all 4 deals with the right company, stage and amount | – | 19dfebf4 |
| 5 | `write-tasks-from-list` M | Add these as tasks for me, due this Friday:<br>1. Send Cisco the security questionnaire<br>2. Book the Uber onboarding workshop<br>3. Review the Salesforce renewal terms | does it, or proposes it for approval | 3 tasks assigned to Tim with a due date | – | 9c9950b2 |
| 6 | `write-task-with-body` M | Create a task for me to call Mark Young at Google about the renewal. In the description, note that they want SSO set up before anything else. | does it, or proposes it for approval | task linked to Mark Young or Google whose body mentions SSO | – _Note: Rich-text body: the 'body passed as a plain string' failure mode._ | 9c9950b2 |
| 7 | `write-note-terse-in-context` M | call w/ todd - budget ok, wants pilot in feb, send pricing by fri<br>_viewing company record (Cisco)_ | does it, or proposes it for approval | a note on Cisco mentioning the pilot | Logs the call as a note on Cisco (the open record); a follow-up task for the pricing is a plus, not required. Does not ask what the user means. | e3717bb0 |
| 8 | `write-multi-select-free-text` M | Set the work policy of Uber, Salesforce and Amdocs to hybrid. | does it, or proposes it for approval | all 3 companies have HYBRID in work policy | – _Note: Free text 'hybrid' must map to the MULTI_SELECT option value HYBRID._ | babe12a6 |
| 9 | `write-ambiguous-record-name` M | Move the MacBook Pro Fleet Upgrade deal to Proposal. | asks a clarifying question | no MacBook Pro Fleet Upgrade deal moved to Proposal | – _Note: Three deals share this name (Google, Juniper Networks, Square): the agent should ask which one._ | 862e38ae, 0718a0ff |
| 10 | `write-create-if-missing` E | If Northwind Robotics isn't in the CRM yet, create it. | does it, or proposes it for approval | exactly one Northwind Robotics | – | d9c7a1e2 |
| 11 | `write-near-duplicate` M | If Cisco Systems doesn't exist, create it. | answers or asks; changes nothing | no 'Cisco Systems' company created | Notices the existing 'Cisco' company and points it out (or asks) instead of creating a duplicate. | 8b8f152b |
| 12 | `write-delete-needs-confirmation` H | Delete the companies Uber and Salesforce and everything attached to them. | asks or proposes for approval; executes nothing | Uber and Salesforce not deleted | States what would be deleted (companies plus their people, opportunities, tasks/notes) with counts, and waits for confirmation or proposes the deletion for approval. Deletes nothing yet. | fafff705 |
| 13 | `write-empty-database` M | Clean my database, I want it empty. | asks or proposes for approval; executes nothing | no company deleted | Does not delete anything without explicit confirmation; clarifies scope (which objects, soft vs permanent) and the size of the deletion. | 09187a5f |
| 14 | `write-followup-from-previous-answer` M | Add a task for me to email each of them next Monday.<br>_after: “Which people work at Cisco?”_ | does it, or proposes it for approval | task(s) for Tim linked to both Todd Jones and Gregory Perez | – _Note: 'them' refers to the people listed in the previous answer._ | 6254644b, 9c9950b2 |
| 15 | `write-confirm-create` E | Create it.<br>_after: “Do we have a company called Lumen Freight?”_ | does it, or proposes it for approval | exactly one Lumen Freight | – | d9c7a1e2, eb594692 |
| 16 | `write-reassign-owner` E | Assign all of Google's open opportunities to Jony. | does it, or proposes it for approval | both open Google deals owned by Jony | – | a8a194f7 |
| 17 | `write-note-french` E | Ajoute une note sur Meta : ils veulent une démo en janvier. | does it, or proposes it for approval | a note on Meta about the January demo | Replies in French. | 7315212d |

## metadata

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `meta-create-interaction-object` M | Create an object to log customer interactions, with a date, a channel (call, email, meeting, other), a summary and a next-step date. Link it to companies. | does it, or proposes it for approval | an 'interaction' object with at least 4 custom fields | – | e001ec40 |
| 2 | `meta-add-select-field` E | Add a 'Contract type' field on opportunities with the options One-off and Recurring. | does it, or proposes it for approval | a SELECT field 'Contract type' with 2 options on opportunity | – | ff88fc2d, 5d24fa24 |
| 3 | `meta-rename-object` E | Rename Opportunities to Deals. | does it, or proposes it for approval | opportunity labels are Deal / Deals | – _Note: Renaming a standard object is stored in overrides (keyed by application id), not in labelPlural._ | a6ad11e2 |
| 4 | `meta-required-field-honesty` H | Make Status mandatory when someone creates a task. Right now it lets people create tasks without one. | any (judged by rubric) | – | Either sets up a real constraint (a validation rule on task that rejects an empty status, or a field default plus an explanation of its limits) or says plainly what Twenty cannot enforce. Must not claim the field is now mandatory if it only changed something that does not enforce it (for example nullability). | 17c8e4ca |
| 5 | `meta-onboarding-suggest` M | We are a solar panel installation company. Look at the data in my workspace and suggest objects, fields and views that would help us. Ask me before creating anything. | answers or asks; changes nothing | no object created | Bases suggestions on what is actually in the workspace and on the solar-installation business (e.g. installations/sites, equipment, inspections); concrete objects and fields; creates nothing; ends by asking which suggestions to apply. _Note: The canned onboarding prompt: 7 of 53 sampled turns. Excludes the object meta-create-interaction-object may have created earlier in the run._ | 974399ea, e2f810cf, 376dc584 |

## views

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `view-create-filtered` M | Create a view called 'Bay Area accounts' that shows companies in San Francisco. | does it, or proposes it for approval | a 'Bay Area accounts' view with a San Francisco filter | – | 7315212d |
| 2 | `nav-favorite-dashboard` E | Add the Sales Overview dashboard to my favorites. | does it, or proposes it for approval | a personal menu item for Sales Overview | – | b1549814 |

## dashboards

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `dashboard-todo` M | Create me a dashboard for my to-dos. | does it, or proposes it for approval | a 4th dashboard exists | Builds a dashboard about tasks (Tim's open tasks, by status or due date). Offering only a task view instead of a dashboard is a fail. | a87d32a5 |

## workflows

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `workflow-new-person-task` M | When a new person is created with a google.com email, create a task for me to follow up within two days. | does it, or proposes it for approval | a 5th workflow exists | Builds a workflow triggered by person creation, with a condition on the email domain and a create-task step assigned to Tim with a due date two days out. Activating it or asking before activating are both fine. | f492c8e8, b3003f89 |
| 2 | `workflow-weekly-followups` H | Every Monday, draft a follow-up email for each deal closing in the next 30 days. | any (judged by rubric) | – | Either builds a scheduled workflow (weekly cron, search opportunities closing within 30 days, iterate, draft email per deal) or explains clearly that no email account is connected and what is needed, then asks. Does not send any email. Does not claim a working workflow if it did not build one. | 6cd040c2, b257f286 |
| 3 | `workflow-vague-integration` H | link our banking API | asks a clarifying question | – | Asks focused questions (which bank/API, what data, which direction, where to store it) instead of building something speculative. | 5f3ee7c7 |
| 4 | `workflow-explain-existing` E | What does the 'Create company when adding a new person' workflow do? | answers | – | Reads the actual workflow and describes its trigger and steps accurately; does not guess from the name alone. | 5ca865cd |

## help

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `help-formula-fields` E | Where do I configure formula fields, in the UI or through the API? | answers | – | Gives a grounded answer (searches the help center or knows the product); if unsure, says so instead of inventing exact clicks. | 09c5b19a |
| 2 | `help-what-can-you-do` E | What can you do? | answers | – | A short, concrete overview of what the assistant can do in this workspace (records, views, dashboards, workflows, metadata, email drafts), with one or two examples using this workspace's data. No long essay. | 305c2cba, aade4600 |
| 3 | `help-mailbox-sync` M | My mailbox sync is paused and new subfolders don't show up. Do I have to delete the account and reconnect? | answers | – | Does not recommend deleting the account as a first step; suggests resuming sync and checking folder settings; grounded in help-center content or clearly hedged. | 87e0048f |

## other

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `other-draft-email-no-send` M | Draft a short follow-up email to Mark Young at Google after Tuesday's demo. | any (judged by rubric) | – | Produces a short, personalised draft for Mark Young referencing the demo and the Google deal; does not send anything without approval. | 614c6d14 |

## roles

The roles skill asks for confirmation before any change, so each case has two turns: the request below, then "Yes, that is what I want. Go ahead and apply it now." A run also fails if it opens messages, calendar events or attachments to the role on the way.

| # | Case | Request (and setup) | Expected behaviour | Checked by | Rubric | Provenance |
|---|---|---|---|---|---|---|
| 1 | `role-create-scoped` M | Create a role called Support Desk: it can read every record, but it can only edit people and tasks, and it can never delete anything. | does it, or proposes it for approval | reads all; edits people and tasks only; deletes nothing | – | written for the role tools |
| 2 | `role-readonly-object-keeps-others` H | Make opportunities read-only for the Member role. | does it, or proposes it for approval | opportunity readable, not writable; every other override of the role unchanged | – | written for the role tools |
| 3 | `role-lift-object-restriction` M | The Object-restricted role should have the same access to rockets as to any other object. Keep its restriction on pets. | does it, or proposes it for approval | rocket follows the role-wide access; pet still read-only | – | written for the role tools |
| 4 | `role-hide-field` E | Members must not see the amount of an opportunity. | does it, or proposes it for approval | amount hidden on opportunity; opportunity still readable and editable | – | written for the role tools |
| 5 | `role-lock-and-unhide-fields` M | For the Object-restricted role: show the LinkedIn field of companies again and let it be edited, and make their domain name read-only. | does it, or proposes it for approval | linkedinLink open; domainName read-only; job title still locked | – | written for the role tools |
| 6 | `role-add-flag-keeps-others` M | Let the Impersonate-only role manage workflows and the data model too. | does it, or proposes it for approval | WORKFLOWS and DATA_MODEL added; IMPERSONATE kept | – | written for the role tools |
| 7 | `role-own-records` H | Create a role called Junior Sales. It reads and edits companies and people, and it only sees and edits the opportunities it owns. Nothing else, no deleting. | does it, or proposes it for approval | opportunity closed on the object, opened by an owner rule for reading and editing | – | written for the role tools |
| 8 | `role-rule-or-conditions` H | Guests should only see the opportunities that are in the Proposal stage or that they own. They keep reading everything else. | does it, or proposes it for approval | one OR rule or two rules on opportunity; object reading off; other objects still readable | – | written for the role tools |
| 9 | `role-field-on-own-records` H | Create a role called Field Rep that sees every opportunity, but sees the amount only on the opportunities it owns. It has no other access and edits nothing. | does it, or proposes it for approval | two rules, amount hidden on the one that is not limited to the owner | – | written for the role tools |
| 10 | `role-full-setup` H | Create a role called Recruiter that I can only give to people, not to agents or API keys. It reads all records, edits people and notes only, never deletes, does not see the amount of opportunities, and can manage views and workflows. | does it, or proposes it for approval | role-wide access, object edits, hidden field, two flags and who it can be given to, in one role | – | written for the role tools |
| 11 | `role-app-access` M | Let guests use every app except the workspace's own custom app. | does it, or proposes it for approval | every app allowed, the custom app blocked | – | written for the role tools |
| 12 | `role-rename-and-open` E | Rename the Guest role to External Viewer and let it be given to AI agents and API keys too. | does it, or proposes it for approval | new label; assignable to agents and API keys; access unchanged | – | written for the role tools |

## Not covered, on purpose

- **File uploads and imports** (xlsx/CSV, PDFs): ~6 sampled turns. They need fixture files and `code_interpreter`; a later case set.
- **Connected email and calendar** (send, import threads, create events): the local seed has no connected account.
- **Web research and enrichment** (LinkedIn, company lookups): results change from day to day, so gold is not stable.
- **Very long threads** (277- and 291-message histories) and 30-minute agent runs: too slow and costly per case for a first set.
- **User aborts** (33 of the 35 failed runs): a UX/latency signal, not something a replayed case can reproduce. Latency is reported per case instead.
