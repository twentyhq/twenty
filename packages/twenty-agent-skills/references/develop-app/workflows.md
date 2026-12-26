# Workflows

Use when the app needs to ship a workflow, or when a logic function should be invocable from the workflow builder.

See `logic.md` for post-install hooks. See `app-structure.md` for source layout.

## Mental Model

Declare app workflows with `defineWorkflow` from `twenty-sdk/define`: one call per workflow, holding a trigger and its steps. Install creates it active; installing a new app version updates it in place. Users can't edit an installed workflow — they duplicate it.

Workflows created at runtime go through the core workflow API (`createCoreWorkflow`, `coreWorkflows`, `coreWorkflowVersions`, …). There is no `Workflow` record in the workspace schema. `createCoreWorkflow` creates the workflow together with its draft first version.

## defineWorkflow

- The workflow and each step need a stable `universalIdentifier`. The trigger's is optional.
- `nextStepIds` wires the graph: the trigger points to the first steps, each step to the steps after it.
- Trigger types: `MANUAL`, `CRON`, `DATABASE_EVENT`, `WEBHOOK`, `APP_EVENT`. `APP_EVENT` takes `settings: { eventUniversalIdentifier }` and only accepts an event the app declares (see `logic.md`); it needs twenty-sdk 2.70.0 or later and `"engines": { "twenty": ">=2.70.0" }`. Its `settings` also take an optional `filter` (`{ stepFilterGroups, stepFilters }`, the shape a `DATABASE_EVENT` trigger uses) on `{{trigger.properties.<name>}}`: an occurrence that does not match starts no run. Shipping a `filter` needs 2.72.0 or later on both, since older servers refuse the unknown setting. A workflow the app ships receives every occurrence of its own events; a workspace workflow on an event with a `connection` property is bound to one account picked in the builder (`settings.connectedAccountId`, not settable from the SDK).
- Every filter condition, in a trigger `filter` or an `IF_ELSE` or `FILTER` step, reads its `stepOutputKey` from a variable: `{{trigger.properties.after.<field>}}` on a `DATABASE_EVENT` (`{{trigger.properties.before.<field>}}` on `deleted` and `destroyed`), `{{trigger.properties.<name>}}` on an `APP_EVENT`, `{{<step universalIdentifier>.<path>}}` for a step's output. A bare name is compared as that literal text, so `defineWorkflow` rejects it.
- Reference objects, fields, logic functions and agents by universal identifier, never by name or id.
- Triggers take optional `name`, `position` and `outputSchema`; steps take optional `position` and `outputSchema`. They only shape the builder view. Omit them to get the derived defaults.
- `position: null` means no position. `outputSchema: {}` means an empty schema; omit `outputSchema` to derive it.
- `twenty app pull` on the workspace Custom application writes builder workflows in this form, keeping the builder's trigger name, positions and output schemas.

## Code Steps

- `CODE` carries its TypeScript source in `input.code`: a module exporting `main`, called with `input.logicFunctionInput`. Use `LOGIC_FUNCTION` for code other workflows or triggers reuse.
- `twenty app pull` writes each code step's source to `<workflow-file-name>/<step-name>.code.ts` beside the workflow file, which reads it back with `readFileSync(join(__dirname, ...), 'utf8')`. Edit that file; keep it exporting `main`.
- A builder Code step created before inline code is reported as unsupported until it is edited once in the builder or upgraded.
- Requires twenty-sdk 2.56.0 or later and `"engines": { "twenty": ">=2.56.0" }`.

## AI Agent Steps

- `AI_AGENT` is one of two kinds. Never mix them: an agent brings its own instructions, model and permissions.
  - Generate step: no agent. It carries its own `instructions`, `modelId`, `modelConfiguration` and `scope` and runs once, with no conversation, no human input and no waiting.
  - Agent step: runs one of the app's agents, named with `agentUniversalIdentifier`. Only this kind takes `humanInputInstructions` and `conversation`; a Generate step with either fails validation.
- Both kinds take the step's `prompt`, `responseFormat` and `workspaceMemberId` (the member the agent's conversation is with).
- `scope` is what the step's AI may reach on top of the permissions of whoever runs the workflow: the grants `recordsPermissions` (all-records actions, plus `objects` with `unreadableFields` and `uneditableFields`), `permissionFlagUniversalIdentifiers`, `canAccessAllApplications`, `applicationPermissions` (per app: `applicationUniversalIdentifier`, `canAccessApplication`, `canAccessAllPermissionFlags`), ... with no identity and no row-level rules. These are a role's grants; `canReadAllObjectRecords`, `objectPermissions` and `fieldPermissions` are deprecated and converted. It resolves like a role whose all-records flags default to off: object actions and permission flags it doesn't grant are denied, system objects stay readable unless it grants more, and unlisted fields follow their object. A Generate step without a `scope` gets no data tools; an Agent step runs with its agent's role.
- A step can only name an agent the app exports. `twenty app pull` reports as unsupported a workflow on any other agent, or with a stored step that has human input instructions or a conversation but no agent.

## Email and Calendar Steps

- `SEND_EMAIL`, `DRAFT_EMAIL` and `CREATE_CALENDAR_EVENT` name their account with exactly one of `connectedAccountId` or `connectedAccountHandle`.
- Use `connectedAccountHandle` (the account's email address) in app code: ids only exist in one workspace. Apply resolves it to the oldest active account with that address that is shared with the workspace (`WORKSPACE` scope) and can run the step, and fails if none can. A member's private account can't be named by handle.
- `twenty app pull` writes a shared account's id as its handle. Private account ids, variables and workspace member ids stay `connectedAccountId`.

## Send to Inbox Steps

- `SEND_CHAT_MESSAGE` posts `title` and `text` to the inbox of `workspaceMemberId`, optionally with a `toolCall` the member approves before the run goes on, and an optional `conversation`.
- Member ids only exist in one workspace: in app code, pass a variable such as `{{trigger.properties.after.assigneeId}}`.
- `assigneeWorkspaceMemberId` (optional, a member id or variable) assigns the conversation while it has no assignee, as on `sendInboxMessage` (see `logic.md`). An assignee who cannot reply (no AI permission) fails the step without writing anything.
- Member mentions in `text`, such as those in a note body passed as `{{trigger.properties.after.bodyV2.markdown}}`, notify those members, as in `sendInboxMessage` (see `logic.md`).

## Manual Record Trigger

- Trigger type: manual record selection.
- The selected record is the trigger payload — no wrapping `record` field.
- Reference fields with `{{trigger.<field>}}`. Do not use `{{trigger.record.<field>}}`.
- For workflows created through the core API only (`defineWorkflow` rejects it): to show the button only for some records, set `settings.conditionalAvailability` to a command menu rule. It needs `SINGLE_RECORD` availability, or saving the trigger fails. It may only read active fields of that object, by `fieldUniversalIdentifier` on `currentRecord`, or `activateCoreWorkflowVersion` fails.

## Lifecycle Through the Core Workflow API

Only for workflows created at runtime, e.g. from a post-install hook, instead of `defineWorkflow`. Always: create → configure draft → activate. Never publish a draft directly.

1. Find the workflow by stable name with `coreWorkflows`, or create it with `createCoreWorkflow`, which produces the draft version.
2. Set the trigger on the draft with `updateCoreWorkflowVersionTrigger`.
3. Add steps with `createCoreWorkflowVersionStep`. It returns a `stepsDiff`, not the step: read the diff for the new step id, then call `updateCoreWorkflowVersionStep` with the full payload.
4. Activate with `activateCoreWorkflowVersion`.

Forbidden:

- Do not set a workflow's status. It follows its versions.
- Do not create versions directly. Start a new draft from an existing version with `createDraftFromCoreWorkflowVersion`.

## Idempotency

Find by deterministic name or slug before creating. Single-record queries throw on absence in some Twenty versions — treat not-found as "needs create."

## Permissions

Seeders need workflow settings permissions on the app role. Grant via `defineRole`. If a typed mutation is rejected from the app context, fix the role — falling back to raw GraphQL signals the wrong scope.

## Invoking Locally

```bash
twenty app exec
```

`twenty app apply` skips install hooks. Run it again after rebuilding to verify idempotency.
