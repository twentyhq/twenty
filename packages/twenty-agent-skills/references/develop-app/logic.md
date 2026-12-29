# Logic

Use this reference for Twenty app logic functions, skills, agents, events, and connection providers.

## Logic Functions

A logic function file should contain trigger registration, input validation, the call out to the work, and the writes back — nothing else. Everything else lives next to it (see `app-structure.md`):

- External API calls → `src/<service>-client/<name>.ts`.
- Response parsing and mapping → `src/utils/<name>.util.ts`.
- Response and DTO types → `src/types/<name>.ts`.
- Shared structure across object types → one mapper factory parameterized by object kind, not parallel functions.

Kebab-case filenames, one export per file. Response/DTO types go in `src/types/<name>.ts` and parsing/mapping helpers in `src/utils/<name>.util.ts` — never export both a type and a util from the same file (a local, non-exported type may stay with the util), and never put multiple function exports in one file. See `app-structure.md`.

Other rules:

- Validate required fields before writes or remote calls.
- Prefer bulk inputs for record actions. If a logic function can be triggered from selected records, the canonical input should be `records: Array<{ id: string; ...fields }>` unless the user explicitly says the function is only for one record.
- Use `id` inside a `records` array for the Twenty record ID. Do not add `recordId`, object-specific IDs such as `companyId`, or flat single-record payloads unless the user explicitly requests a single-record contract.
- Return a bulk summary with per-record results for multi-record actions, including counts for success, no match, and failed records.
- Prefer idempotent behavior for jobs and repeated invocations.
- Read secrets through the application-config helper, not raw `process.env`.
- Twenty redacts the value of each secret variable (8 characters or more, as written or JSON-escaped) and anything shaped like a JSON Web Token, which covers its own access tokens, from logic function logs and errors as `[REDACTED]`; it does not catch a secret in another encoding, such as base64, and leaves returned data unchanged, so still never log or return one.
- Declare `allowedOutboundHosts` on `defineApplication` with every host the logic functions call (lowercase hostnames, or `*.example.com` for subdomains; no IPs, ports or paths; up to 50). Once declared, anything else fails with `ERR_OUTBOUND_HOST_NOT_ALLOWED` and UDP is refused; Twenty stays reachable. It stops ordinary exfiltration, not code written to get around it, so never present it as protection for secrets. Omit it only when the hosts are not known ahead of time. Requires `"engines": { "twenty": ">=2.66.0" }`.
- An application variable declared with `scope: 'USER'` is in `process.env` with the value of the member who triggered the run, or its default until they set their own; a run nobody triggered (cron, install hooks) gets no user variables. That member is not always the one the run is about: a database event runs as whoever edited the record. For example, with a user `SLACK_TOKEN`, a function on opportunity update posts with the editor's token, not the opportunity owner's. When the run is about someone else or every member, read the values with `myUserApplicationVariables` through `new MetadataApiClient({ runAs: 'application' })`.
- Twenty injects `TWENTY_API_URL`, `TWENTY_INTERNAL_API_URL` (only when the operator sets `SERVER_INTERNAL_URL`), `TWENTY_APP_ACCESS_TOKEN`, `TWENTY_APP_APPLICATION_ACCESS_TOKEN`, `TWENTY_API_KEY`, `TWENTY_FUNCTIONS_URL`, `TWENTY_SERVER_ROUTES_URL` and `APPLICATION_ID` into every run. Never declare an application or server variable with one of these names, or any other name starting with `TWENTY_`: the manifest is rejected on sync and publish.
- Call Twenty through the generated clients or `RestApiClient`, which pick the right URL. With raw `fetch`, use `process.env.TWENTY_INTERNAL_API_URL || process.env.TWENTY_API_URL` for requests. Build URLs handed to browsers or other services, such as webhook URLs, from `TWENTY_API_URL` or `getServerRouteUrl`, never from `RestApiClient.resolveUrl`, which can return the internal URL in a logic function.
- To register a server route with a webhook provider, build its URL with `getServerRouteUrl(logicFunctionUniversalIdentifier)` from `twenty-sdk/utils`. It returns `/webhooks/server/<applicationRegistrationId>/<logicFunctionUniversalIdentifier>` on the server's URL, and only works inside a logic function of an application. Do not build the URL by hand.
- To tell a company email address from a personal one, call `isWorkEmail(address)` from `twenty-sdk/email`; it uses the same list of free and disposable providers as Twenty itself. Lowercase the address first, the domain is compared as written. Import it only in the functions that need it: the list weighs about 240 KB and is bundled into each function that imports the entry. Do not keep your own list of providers.
- Do not hide customer-impacting side effects behind UI-only actions.
- When a queued run must not end silently (a user is waiting on its result), add `onJobFailure` next to `handler` in `defineLogicFunction`. Twenty calls it, as its own queued job, once a queued run fails and will not be retried (thrown error, timeout, `RetryableLogicFunctionError` after `maxRetries`, platform error on the last attempt, or a worker crashing twice), with a `LogicFunctionJobFailure` from `twenty-sdk/logic-function`: `{ payload, error: { type, message }, job: { id, attemptsMade } }`. Record the failure or tell the user there; do not redo the work, which may have partly run. It does not run for runs outside the queue (tool calls, workflow steps, server route resolvers) or when `onJobFailure` itself fails. Set `retryLimit` (0-10) on the function to give every queued run of it the same retry budget; `enqueueJobs({ retryLimit })` overrides it per call.
- Declare what starts a logic function or an agent with `defineTrigger` from `twenty-sdk/define`, one file per trigger in `src/triggers` (`twenty app add trigger` creates one). Set `logicFunctionUniversalIdentifier` or `agentUniversalIdentifier`, then `type` and `settings`: `CRON` (`{ pattern, spreadMs? }`), `EVENT` (a record event or one of the app's own events) or `ROUTE` (`{ path, httpMethods, isAuthRequired, forwardedRequestHeaders? }`). An agent refuses `ROUTE`, and a record event for an agent needs one object and one action, not `*`. A target takes up to 20 triggers, and two routes of the app cannot share a method and a path. Needs twenty-sdk and server 2.78.0 or later (`"engines": { "twenty": ">=2.78.0" }`). See the [triggers guide](https://docs.twenty.com/developers/extend/apps/logic/triggers.md).
- `cronTriggerSettings`, `eventTriggerSettings`, `databaseEventTriggerSettings` and `httpRouteTriggerSettings` on a function, and `triggers` on an agent, are deprecated but still work. When you move one to its own file, remove the inline form in the same change, or the target runs twice. `twenty app pull` moves an agent's inline triggers for you and keeps their identifiers.
- A workspace can pause a trigger the app ships, but not edit or delete it. `isActive` is only read when the trigger is first installed; later syncs keep the workspace's choice.
- A cron trigger fires at the same minute in every workspace that installed the app. For a sweep, set `spreadMs` in its `settings` (integer, 2 minutes to 24 hours): each workspace then runs at its own stable offset in `[0, spreadMs)`, whole minutes. It shifts the cron's phase, not its frequency, and does not cap how many workspaces run in the same minute. Prefer it over a random `delayMs` in the cron handler.
- A record event trigger takes an optional `condition`, a rule expression the record must meet, written like a validation rule (`stage == 'CUSTOMER' and previous.stage != 'CUSTOMER'`); it needs `objectUniversalIdentifier`. Related fields are read at dispatch with the app's permissions (`company.employees > 100`). `previous.` reads the record's own fields before the update and the id of a record it pointed to (`previous.company.id != company.id`), no other field of a related record. `event` reads the event itself (`event.userId`, `event.properties.updatedFields`).
- To pace a fan-out against a rate limit, pass `limiter: { max, durationMs }` to `enqueueJobs` (`durationMs / max` between 100 ms and 1 hour). Runs are spaced evenly, and calls for the same function with the same values share one schedule, with no horizon. Do not combine it with `delayMs`, even `0`: the call is rejected with `INVALID_INPUT`. Each job returned by `enqueueJobs` and `getJobs` carries `scheduledAt`, when it first became eligible to run (epoch ms). It never changes after insertion and is not a start-time guarantee.
- To take a connection in a workflow action, declare a string input with `format: 'connection'` in `workflowActionTriggerSettings.inputSchema`: the step shows a picker of the app's connections with an **Add account** row, and the handler receives the picked connection id. Needs twenty-sdk and server 2.72.0 or later (`"engines": { "twenty": ">=2.72.0" }`); older servers refuse the format at sync.
- To take files in a workflow action, declare an input `{ type: 'files', label: 'Attachments' }` in `workflowActionTriggerSettings.inputSchema`. The step shows the same upload field as Send Email, and the handler receives `SendAppMessageAttachment[]` from `twenty-sdk/logic-function`: `{ filename, contentType, size, downloadUrl }`, the same shape as the attachments of a message an app sends, where `downloadUrl` is a signed link to download the content with a plain `fetch`. The step fails when a file no longer exists. Requires `"engines": { "twenty": ">=2.72.0" }`.
- To store a file too large to hold in memory (a call recording), get an upload target from the metadata API's `createFileUpload` mutation, stream the download to it with `uploadOrThrow({ body, sizeBytes, uploadUrl, contentType, signal, onProgress })` from `twenty-sdk/logic-function`, then call `completeFileUpload`. It sends over `node:http` without buffering and throws `UploadFailedError` (with `statusCode`) on a non-2xx answer; `onProgress` receives the bytes sent so far. `sizeBytes` is sent as the upload's `Content-Length`, so refuse a download without a known length instead of passing 0. Do not copy your own streaming-upload helper.
- To limit who may call a function, list permission flags in `requiredPermissionFlagUniversalIdentifiers` on `defineLogicFunction`: system flags (`SystemPermissionFlag.…`) or flags the app declares with `definePermissionFlag`. The caller's role must grant every one. This applies to calls from the AI chat, agents, MCP and server routes that require auth, and to workflow steps that run the function, checked when the step runs against whoever the run acts as (the member who started a manual run, the creator for an automatic one, the app for an app's own workflow). Runs a trigger starts (cron, events, public routes) and calls with the app's own token are not checked. A function without flags is open to every role allowed to use the app. AI agents get a function as a tool only when their role allows both. Requires `"engines": { "twenty": ">=2.76.0" }`.

Soft cap: a `*.logic-function.ts` or `*.post-install.ts` file over 200 lines is a refactor signal.

## Bulk Record Actions

Bulk is the default logic-function contract for actions that may run from front component selection. The front component should gather selected records and invoke the function once. Do not make the front component loop over selected records and execute the same logic function repeatedly unless there is an explicit single-record requirement.

Preferred input:

```ts
type BulkInput<TRecord extends { id: string }> = {
  records: TRecord[];
};
```

Preferred output:

```ts
type BulkResult = {
  ok: boolean;
  enrichedCount: number;
  noMatchCount: number;
  failedCount: number;
  results: Array<{
    id: string;
    status: 'ENRICHED' | 'NO_MATCH' | 'FAILED';
    pdlId?: string;
    error?: string;
  }>;
};
```

For existing single-record functions that are being upgraded to selected-record actions, replace the old flat input with `records: Array<{ id: string; ...fields }>` unless the user explicitly asks for backward compatibility.

Extract and test:

- input normalization for the canonical bulk shape;
- per-record validation;
- external API payload mapping;
- per-record result mapping;
- summary count aggregation;
- error message normalization.

## Skills And Agents

Skills and agents should describe when they apply, what context they need, and what output is expected.

When adding AI behavior:

- Make trigger rules concrete.
- Keep instructions grounded in available app data and tools.
- State when the agent should ask for missing workspace or record context.
- Avoid exposing raw IDs, timestamps, or nested API output to end users when a readable answer is possible.
- A `defineSkill` `name` must be lowercase letters, digits and single hyphens (`meeting-prep`), up to 64 characters; the build and `twenty app apply` reject any other name.
- A `defineAgent` `roleUniversalIdentifier` must reference a role the app defines, and the application role (`defineApplicationRole` or `defaultRoleUniversalIdentifier`) must cover every permission that agent role grants. The build and `twenty app apply` fail otherwise, listing the excess grants.

### Following An Agent Conversation

`runAgent` (from `twenty-sdk/logic-function`) returns `{ threadId, runId, status, result, error, success }`; `runId` is the turn the call opens, which its messages carry as `turnId`. An app follows a conversation it holds with its agent through the chat's own API, named by the agent and the `thread` key it passes to `runAgent`:

```ts
import { listConversationMessages, streamConversation } from 'twenty-sdk/logic-function';

const conversation = { agentUniversalIdentifier, threadKey: 'deal-42' };
let maxCatchupSeq: number | undefined;

// subscribe before reading the history, so nothing streamed in between is lost
for await (const event of streamConversation({ ...conversation, signal })) {
  if (event.type === 'keepalive' && maxCatchupSeq === undefined) {
    const { messages, streamCatchup } = await listConversationMessages(conversation);
    showMessages(messages);
    for (const chunk of streamCatchup.chunks) showChunk(chunk);
    maxCatchupSeq = streamCatchup.maxSeq;
  }
  if (event.type === 'stream-chunk' && (event.seq ?? 0) > (maxCatchupSeq ?? 0)) showChunk(event.chunk);
}
```

- `streamConversation()` yields events of type `AgentStreamEvent`. These include `stream-chunk` (an AI SDK `UIMessageChunk` with a `seq`), notifications such as `message-persisted`, `queue-updated` and `stream-error`, and a periodic `keepalive`. Pipe chunks into `readUIMessageStream()` from `ai` to build messages as the chat does.
- Messages come as AI SDK `UIMessage`s, as the chat builds them, with the run in `metadata.turnId`. `streamCatchup` holds the chunks of a reply still streaming: show them, then skip live chunks whose `seq` is at most `streamCatchup.maxSeq`.
- The first event once connected is a `keepalive`: read the history then. The stream stays open until `signal` aborts or the loop breaks, and throws if the connection drops; stream again to resume. It can start before the first run reaches the conversation.
- Both need an application token and reach only the app's own conversations. Turns a member opened elsewhere, such as in the chat, show only their text, in the history, live and in the agent's next run, where their other chunks arrive as empty `message-metadata` chunks so `seq` stays gapless. Turns the app ran as a member stay whole when the app reads on its own. Requires `"engines": { "twenty": ">=2.56.0" }`.

## Roles And Record Permissions

- To request access to every inbox channel, set `canAccessAllInboxChannels: true` at the top level of `defineRole` or `defineApplicationRole`. For access to specific channels, leave it unset or set it to `false` and list the role on those channels.
- Each role says which installed apps its holders may use: otherwise an app's functions (as AI tools, workflow steps and routes), agents, skills and MCP servers are refused. Its front components and commands still show where page layouts place them and fail with the function's error; a layout's visibility rule hides them from a role. Set `canAccessAllApplications: true` at the top level of `defineRole` or `defineApplicationRole` when the role must call other apps' functions, or list specific apps in `applicationPermissions` (`applicationUniversalIdentifier`, `canAccessApplication`, `canAccessAllPermissionFlags`; unset means `false`, and an entry wins over `canAccessAllApplications`). An app's own token always reaches its own functions. Workspace admins pick specific apps in role settings. Requires `"engines": { "twenty": ">=2.76.0" }`.
- `canAccessAllAgentChatChannels` is deprecated. The SDK warns when you use it, and the server still reads it from manifests. If you supply both keys, `canAccessAllInboxChannels` wins.
- Declare what a role can do on records in `recordsPermissions` of `defineRole` / `defineApplicationRole`:
  - `canReadAllRecords`, `canCreateAllRecords`, `canUpdateAllRecords`, `canSoftDeleteAllRecords`, `canDestroyAllRecords` at its top level apply to every object. Create follows update when unset.
  - `objects` lists what differs for one object (`objectUniversalIdentifier`): the same five grants for all its records, `unreadableFields` and `uneditableFields` (field universal identifiers), and `rowLevelRecordsPermissions`.
  - A row-level rule grants `canReadRecords`, `canCreateRecords`, `canUpdateRecords`, `canSoftDeleteRecords`, `canDestroyRecords` on the records matched by the `predicates` and `predicateGroups` nested in it. Give every rule, predicate and group a stable `universalIdentifier`.
- An all-records grant wins over a rule. When the role grants an operation for every object, set the object's `can…AllRecords` to `false` for the operations its rules restrict; `defineRole` warns about a shadowed rule.
- A rule with `unreadableFields` or `uneditableFields` needs at least one predicate group.
- `canReadAllObjectRecords` and its siblings, `objectPermissions`, `fieldPermissions`, `rowLevelPermissionPredicates` and `rowLevelPermissionPredicateGroups` on a role are deprecated. They still build, with a warning, and the server converts them on sync. Do not mix them with `recordsPermissions` on one role.
- Servers older than 2.59 ignore `recordsPermissions`: declare `"engines": { "twenty": ">=2.59.0" }` when the app must not install on them.

## AI Generate

`ai.generate` calls a model with no agent and no conversation. Import it from `twenty-sdk/logic-function`.

```ts
import { ai } from 'twenty-sdk/logic-function';

const { success, text, error } = await ai.generate({
  input: 'Is Acme a good fit for us?', // or RunAgentMessage[] ({ role, content })
  instructions: 'Qualify leads for Twenty in one sentence.',
});
```

For JSON, pass a `responseFormat`: the schema goes on the model request itself, so the answer takes one request (plus tool steps when a `scope` grants tools), and comes back in `object`:

```ts
const { object } = await ai.generate({
  input: 'Is Acme a good fit for us?',
  responseFormat: {
    type: 'json',
    schema: {
      type: 'object',
      properties: { fit: { type: 'boolean' }, reason: { type: 'string' } },
    },
  },
});
```

- Without a `scope` the model gets no data tools. A `scope` (`AiRunScope`) grants tools on the objects it names, and can only narrow what the caller may already reach. It declares record access in `recordsPermissions`, like a role. `canReadAllObjectRecords` and its siblings, `objectPermissions` and `fieldPermissions` on a scope are deprecated and converted.
- The call runs as the caller (the member a user-scoped token belongs to, else the app, else the API key) and never exceeds the app's role. From a logic function it follows the default clients: the person who triggered the run, within the app's role, or the app when nobody did. The app needs a default role with the AI permission flag.
- `modelId` is optional; the workspace default model is used when unset.
- It returns `{ success, text, object, error, runId, usage }`: `text` for a text response, `object` for a JSON one (the other is `null`), `error` when `success` is false, `runId` for the recorded run and `usage` as `{ inputTokens, outputTokens }`, which counts the steps that finished before a failure too. A run that fails comes back as `success: false` rather than a throw (a call that cannot start a run, such as invalid input, still throws), so check `success`.
- To stream the reply, pass `onChunk` (and optionally `signal`): the SDK subscribes to the run first, waits until the subscription is live, then starts it, hands each AI SDK `UIMessageChunk` to `onChunk`, and resolves with the same result once the last chunk is delivered. If the stream's end never arrives, it stops reading after 5 s without a new chunk once the result is in, then still delivers every chunk already received; once the stream is live, a failure of it only stops the chunks, and the call still resolves with the billed result. The call rejects when the subscription fails before it goes live, so the run never starts, or when `onChunk` throws. Aborting `signal` rejects the call and closes the stream; the run itself goes on.
- An app follows only its own runs, so `onChunk` needs an app token. Requires `"engines": { "twenty": ">=2.56.0" }`.

## Inbox Messages

`sendInboxMessage` posts a message from the app in the chats of one or more workspace members, in an inbox channel the app ships, or both. Import it from `twenty-sdk/logic-function` in a logic function and from `twenty-sdk/front-component` in a front component; the inbox helpers are the same in both.

- `workspaceMemberIds` lists the members who receive it, and `text` is the message, in markdown. List at least one member unless `inboxChannelUniversalIdentifier` names a channel; a send with neither is refused. The first member of a new conversation owns it and the others follow it; a later send with the same key that lists new members adds them.
- `assigneeWorkspaceMemberId` (optional) assigns the conversation to a member, who gets it in their inbox unread and follows it. A send assigns it only while it has no assignee, so later sends never replace one a member picked; after a member unassigns it, the next send with an assignee assigns it again. The assignee need not be in `workspaceMemberIds`, and one who cannot reply (no AI permission) fails the send with `CHAT_THREAD_ASSIGNEE_CANNOT_REPLY` without writing anything. In a channel, the assignee marking it done in their inbox marks it done in the channel too.
- `threadKey` picks the conversation per app, shared by every member it is sent to: a new key starts one titled `title`, a known key adds to it. `idempotencyKey` identifies the message in it, so sending again with the same keys writes nothing and retries never duplicate it.
- `toolCalls` (optional) ends the message on up to 10 actions, in order, each `ask_question` (one multiple-choice question), `request_form` or `propose_tool_call`, which pause the conversation until the member answers, or one of the app's own tools by `logicFunctionUniversalIdentifier`, rendered by its front component without pausing. The member answers each call on its own, like a stack the assistant proposes, and the assistant takes over after the last answer. A message with more than 10 calls or one invalid call is refused without writing anything.
- `toolCall` is deprecated and will be removed: it takes a single action, like `toolCalls` with one entry. Use `toolCalls`, and never set both.
- `propose_tool_call` takes `toolName`, `arguments` and a one-sentence `summary`. The tool must be one the app's default role could run itself, such as `create_one_person` or `update_one_opportunity` (with `id`), or `send_email` / `draft_email` (`recipients`, `subject` and a `body` that names its format: an email document `{ type: 'doc', content: [...] }` or plain text `{ type: 'text', text }`; a bare string or HTML is rejected), which need no permission of the app. The member reviews the call, edits it if they want, and the approved call runs with their own access.
- A conversation waits on one message at a time: another message with a call the member answers (`ask_question`, `request_form`, `propose_tool_call`) fails with `THREAD_AWAITING_ANSWER` until they have answered every call of the waiting one. Plain messages and app tool calls are still accepted.
- A conversation its owner deleted is gone for every member and is not recreated.
- The app's default role needs `SystemPermissionFlag.AI`, and every member needs the AI permission.
- The message is always from the app. The call runs like the default clients: as the member who triggered the run or looks at the page, who then needs the AI permission too, or as the app when nobody triggered the run. In a front component an expired token is refreshed once before the call is retried.
- Write mentions with `await inboxMention({ workspaceMemberId })` and record chips with `await inboxReferenceRecord({ objectNameSingular, recordId })`, never by hand. Both read the label the chip shows (the member's full name or email, the record's label identifier), so the caller needs read access to the member or record.
- A member mentioned in `text` is notified (the conversation lands in their inbox, unread, with a mention to resolve) without being listed in `workspaceMemberIds`; the owner can be mentioned too. A mentioned member who cannot have the conversation is skipped, and the message is still written. Mentions notify once, when the message is first written: a retry with the same keys notifies no one. Mentions in code or with escaped brackets never notify.
- `INBOX_ASSISTANT_MENTION` is the composer's mention of the assistant.
- `await attachRecordToInboxThread({ threadId, objectNameSingular, recordId })` links a conversation to a person, company, opportunity or custom object record, and `detachRecordFromInboxThread` with the same input removes the link. Both are idempotent and run with the same access as `sendInboxMessage`: a member must be able to edit the conversation, and the app can act on one it wrote in or one its default role was granted (`THREAD_NOT_FOUND` otherwise). The record must be readable with that access (`RECORD_NOT_FOUND` otherwise).
- `await assignInboxThread({ threadId, assigneeWorkspaceMemberId })` assigns, reassigns or (with `null`) unassigns a conversation after it is open; leaving the field out fails with `INVALID_CHAT_THREAD_ASSIGNEE`. Same access as `attachRecordToInboxThread` (`THREAD_NOT_FOUND` otherwise). The assignee gets it as with `assigneeWorkspaceMemberId` on `sendInboxMessage` and must be able to reply (`CHAT_THREAD_ASSIGNEE_CANNOT_REPLY` otherwise, nothing changes); a previous assignee keeps following it. Assigning the current assignee again changes nothing, so the call is safe to repeat (only a call that runs for that member brings it back to their own inbox).
- `await archiveInboxThread({ threadId, workspaceMemberIds })` archives a conversation the app wrote for those members, as if each archived it from their inbox, for work done elsewhere (an email sent from Gmail). App tokens only; every member must be able to read the conversation, or it fails with `THREAD_NOT_FOUND` and archives it for nobody. A new message brings it back. Without `workspaceMemberIds` it marks the conversation done in its channel instead, leaving members' inboxes alone (`CHAT_THREAD_NOT_IN_CHANNEL` if it is in none).

### Inbox Channels

`defineInboxChannel({ universalIdentifier, name, icon, color, roleUniversalIdentifiers })` from `twenty-sdk/define` declares a channel, a shared place for the app's conversations such as a triage queue, in `src/inbox-channels/`.

- `roleUniversalIdentifiers` opens it to roles the app ships; list the app's default role so the app can post to it. Workspaces open it to their own roles in Settings.
- Workspaces can rename, recolor and reorder it, and later syncs keep their changes. They cannot delete it. Removing it from the app, or uninstalling the app, deletes it and moves its conversations to General.
- `sendInboxMessage({ inboxChannelUniversalIdentifier, ... })` files a new conversation in the channel, as well as an earlier one under the same `threadKey` that is in no channel and has no owner; one that a member moved stays where it is. List `workspaceMemberIds` as well to also bring it to their inbox. A conversation started with no member has no owner, so later sends cannot add members to it (`THREAD_NOT_FOUND`) and its mentions notify no one: name the members on the first send.
- At least one of the caller's roles must be listed on the channel or have `canAccessAllInboxChannels: true`. Every limiting role must also meet one of those conditions. Otherwise the call fails with `CHAT_CHANNEL_NOT_FOUND` and writes nothing.

## Events

Events are in beta. To record that something happened in the app's domain, declare the event with `defineEvent` from `twenty-sdk/define` and emit it with `emitEvent` from `twenty-sdk/logic-function`. See the [events guide](https://docs.twenty.com/developers/extend/apps/logic/events.md).

- `name` and property names are camelCase; an event name is unique within the app. Dotted names are reserved for events Twenty emits.
- `schema` is an object schema in the tool trigger `inputSchema` format: property `type` is `string` (optionally `format: 'date-time'`, `'uuid'` or `'connection'`: the id of one of the app's connections, at most one per event and required; workspace workflows then listen to one picked connection; 2.72.0 or later on both sides), `number`, `integer`, `boolean` or `record` (with `objectUniversalIdentifier`), or left out for any JSON value. `required` lists the required properties. Properties are flat, up to 50.
- `emitEvent({ event, properties, id })` names the event by `event` or by `eventUniversalIdentifier`, never both. Set `id` (jobId rules) when a retry could emit the same occurrence twice. It is refused when the event is not the app's, a property is undeclared or mistyped, or the payload exceeds 32 KB, and returns the occurrence `id` and `occurredAt`.
- To run a logic function of the same app on each occurrence, add a `defineTrigger` with `type: 'EVENT'` and `settings: { on: 'appEvent', eventUniversalIdentifier }`. It receives the occurrence (`AppEventPayload`: `{ id, type, occurredAt, properties }`) as a queued job with no member, like a cron run. A trigger on an event the app does not declare fails to sync.
- To run an agent of the same app on each occurrence, use the same trigger with `agentUniversalIdentifier`, and `targetSettings: { instructions }` to tell it what to do. The run gets the event type, time and properties, and counts toward the agent's run limit.
- An agent trigger takes an optional `targetSettings.conversation: { scope }`. With `'RUN'`, the default, each firing starts a new conversation. With `'TRIGGER'`, every run the trigger starts continues one conversation, so the agent sees its earlier firings; a firing that finds it paused on a wait starts its own. Use `'TRIGGER'` for low-frequency triggers only: the conversation's history is not capped.
- To ship a workflow on an event of the same app, give `defineWorkflow` an `APP_EVENT` trigger (see `workflows.md`); this needs twenty-sdk 2.70.0 or later and `"engines": { "twenty": ">=2.70.0" }`. Every declared event is also offered as a workflow trigger under **Apps** in the builder; runs receive the occurrence as `{{trigger.properties.<name>}}`. A member can add conditions on those properties in the trigger (Twenty 2.72.0 or later); an occurrence that does not match starts no run. Any member who builds a workflow can see the properties, so include only what they may see and prefer record IDs to content.
- Nothing else receives an occurrence yet: do not use an event to notify a person or a front component.

Requires `"engines": { "twenty": ">=2.66.0" }`.

## Connection Providers

For third-party connections:

- Keep secrets out of source and public assets.
- An OAuth provider's client secret (the server variable named by `clientSecretVariable`) is only used by Twenty to exchange and refresh tokens: it is undefined in `process.env` in logic functions, while the client ID is still available. Do not read it, and do not skip a check such as webhook signature verification because it is missing.
- Document required OAuth or API setup in the app README or listing.
- Verify failure states for expired or missing credentials.
- When the provider can say which account a token belongs to (team, organization, user), declare `identifyAccountLogicFunctionUniversalIdentifier` so a reconnect that authorizes a different account is refused instead of overwriting the connection. Write the handler as one request to the provider's "who am I" endpoint, return the id as a string (optionally with a `handle`, and a `name` that names a new connection, e.g. the account owner's full name; `name` requires `"engines": { "twenty": ">=2.66.0" }`), and return `{ externalAccountId: null }` when there is no stable id. For an OpenID Connect provider that names the account only in its `id_token` claims, read the payload's `idToken` instead of calling an endpoint: Twenty fetched it from the provider's token endpoint over TLS itself, so it is not caller-supplied and Twenty does not verify its signature; decode it and check `iss` and `aud` before trusting a claim (`idToken` requires `"engines": { "twenty": ">=2.67.0" }`).
- When a valid connection can still reach less than the app needs (a GitHub App installed nowhere, a tenant waiting on admin consent, scopes the user unticked), declare `checkConnectionLogicFunctionUniversalIdentifier`. It receives `{ connectionProviderId, connectionProviderName, connectedAccountId }`, runs as the member viewing the connection (call `getConnection(connectedAccountId)` for a fresh token), and returns the health check shape: `{ status: 'OK' }` or `{ status: 'WARNING' | 'ERROR' | 'INFO', title, description?, action?: { label, location? } }`. Twenty shows it on the connection's row and as a banner wherever the provider's connections are listed, and runs it again when the member chooses Check again after following the result's link. `action.location` may be an internal path or an https URL on the provider's own OAuth or resource hosts; any other link is dropped. Throw rather than guess when the provider cannot answer: a failed check shows nothing. Requires `"engines": { "twenty": ">=2.66.0" }`.
- Set `scope` on `defineConnectionProvider`: `'WORKSPACE'` (default) when the app uses one connection shared with the workspace, `'USER'` when each member connects their own account. One scope per provider; declare two providers when the app needs both. A provider's scope cannot change in a later version: declare a new provider with a new `universalIdentifier` instead, which deletes the old provider's connections on upgrade, and deletes existing `'USER'` connected accounts left on a `'WORKSPACE'` provider. Members add, reconnect and remove `USER` connections from the app's page under Settings > User > Apps preferences, but that page is not enabled in every workspace yet, so do not rely on a `USER` provider for a feature every workspace needs now. Requires `"engines": { "twenty": ">=2.49.0" }`.
- For services that connect accounts through their own hosted flow instead of OAuth (Unipile, Plaid, Merge), declare `type: 'custom'` with `custom.authorizeLogicFunctionUniversalIdentifier` (return `{ authorizationUrl }` built with the given `callbackUrl`) and `custom.callbackLogicFunctionUniversalIdentifier` (receives each `GET` return and `POST` notification to that URL with its query, headers, body and `rawBody`; verify a signed notification over `rawBody`, confirm the account with the service, then return `{ externalAccountId, handle?, name?, accessToken? }` (`name` names a new connection, e.g. the connected user's full name, and requires Twenty 2.66.0), or `null` when the request carries no account). Both run within 10 seconds. Connections carry `providerType`: an `'oauth'` connection always has an `accessToken`, a `'custom'` one has `null` unless the callback returned one, so call the service with the app's own key and `externalAccountId`. Release upstream state in `onDisconnectLogicFunctionUniversalIdentifier`; Twenty does not refresh or revoke custom connections. The `type` cannot change after the first sync; declare a new provider with a new `universalIdentifier` instead. Requires `"engines": { "twenty": ">=2.52.0" }`. On Reconnect, the authorize payload also carries `reconnectingConnection` (`id` and the stored `externalAccountId`): pass it to the service's re-authentication mode (Unipile: `account_id` in place of `providers` on `POST /v2/auth/link`) so it keeps the same account, since a new one is refused as a mismatch. It is absent on Add connection and on servers before 2.73.
- For a service that authenticates with a key the user copies from its settings (Front, Intercom, personal access keys), declare `type: 'api-key'` with no config block. Add connection and Reconnect open a settings page where the member pastes the key; Twenty stores it encrypted and connections report `providerType: 'api-key'` with the key as `accessToken`. Declare an `identifyAccountLogicFunctionUniversalIdentifier`: it runs with the pasted key as `accessToken` before anything is saved, so one call to the service's "who am I" endpoint checks the key and names the connection, and a throw rejects the key. Twenty never refreshes or revokes it; call `reportConnectionAuthFailure` when the service rejects it. Requires `"engines": { "twenty": ">=2.59.0" }`.
- For a service that publishes its OAuth settings, such as a remote MCP server, declare `type: 'oauth-discovery'` with `oauthDiscovery: { resourceUrl }` (an HTTP or HTTPS URL). Twenty discovers the authorization server from the resource and identifies itself with its client metadata document or registers a client dynamically, so there is no client id, secret or `serverVariables`. Its connections report `providerType: 'oauth'` and refresh like any OAuth connection. Requires `"engines": { "twenty": ">=2.59.0" }`.

## Messaging Providers

To let members reply to an app's message channels, declare `defineMessagingProvider` with a kebab-case `name`, a `displayName`, the `connectionProviderUniversalIdentifier` it sends through, and a `sendMessageLogicFunctionUniversalIdentifier`:

- Bind each channel to it with `messagingProvider: { universalIdentifier }` on `createMessageChannel` or `updateMessageChannel` (`null` unbinds). The provider must use the channel account's connection provider. A channel without one, or whose provider or function is gone, only ingests.
- The send function receives `{ messagingProviderName, connectedAccountId, messageChannelId, threadExternalId, text, idempotencyKey, recipients, conversationStyle, email? }` (type `SendAppMessagePayload`; `recipients` are the latest message's participants, or the picked `To` addresses when `conversationStyle` is `'email'`, where `email` carries `subject`, `html`, `cc`, `bcc` and `inReplyToExternalId`), must deliver the reply and return `{ externalId, sentAt? }`. Twenty then records it in the thread, and a later ingestion of the same `externalId` is a no-op. Throw on failure so nothing is recorded. A `sendAppChannelMessage` retry with the same `idempotencyKey` records the delivered reply without calling the function again; forward the key to the provider when it supports idempotent sends. The `email` block and `conversationStyle` on the payload require `"engines": { "twenty": ">=2.58.0" }`.
- `sendAppChannelMessage` also takes `attachments` (at most 20, each `{ id, name }` of an uploaded email attachment file), and the reply's `text` may then be empty. The send payload carries them as `attachments` (type `SendAppMessageAttachment[]`, empty for text-only replies): each has `filename`, `contentType`, `size` and a signed `downloadUrl` to fetch the bytes from. Throw when the provider cannot deliver a file. Requires `"engines": { "twenty": ">=2.59.0" }`.
- Optionally declare a `markThreadAsReadLogicFunctionUniversalIdentifier`. When the owner of a bound channel opens one of its threads in Twenty, it receives `{ messagingProviderName, connectedAccountId, messageChannelId, threadExternalId }` (type `MarkAppThreadAsReadPayload`) so the app can mark the conversation as read upstream. Calls for the same thread are throttled for 30 seconds; Twenty keeps no read state itself. Requires `"engines": { "twenty": ">=2.59.0" }`.
- Optionally declare a `startConversationLogicFunctionUniversalIdentifier` to let members start a conversation with a Person from Twenty (`startAppChannelConversation`). It receives `{ messagingProviderName, connectedAccountId, messageChannelId, text, idempotencyKey, recipients }` (type `StartAppConversationPayload`; each recipient has `personId`, `displayName` and the `handle` Twenty knows or `null`) and returns `{ externalId, threadExternalId, sentAt?, recipients? }` (`recipients` gives the resolved `{ personId, handle }` when Twenty had none). Twenty records the message in a new thread linked to the Person. Not available on `'email'` style providers. Requires `"engines": { "twenty": ">=2.66.0" }`.
- Declare one messaging provider per kind of messaging (LinkedIn, WhatsApp) even when they share a connection provider. Its connection provider cannot change after the first sync; declare a new one with a new `universalIdentifier` instead. Requires `"engines": { "twenty": ">=2.52.0" }`.
- Set `conversationStyle` on a messaging provider to choose its layout: `'chat'` (bubbles grouped by sender, like a messaging app) or `'email'` (email thread layout). Without it, app channels keep the chat layout. Requires `"engines": { "twenty": ">=2.58.0" }`.
- To store a message's files (images, videos, voice notes), upload each one with `uploadMessageAttachment({ filename, content })` from `twenty-sdk/logic-function`, which needs the `UPLOAD_FILE` permission flag on the app's role, and pass the returned `{ fileId, label }` in the message's `attachments` on `ingestMessages` (at most 20). Files are stored only while the message has none, and each ingested message reports `hasAttachments`: ingest the text first, then upload only for messages that come back without attachments, since an uploaded file no message holds is kept. The file name's extension decides how the conversation shows it. Requires `"engines": { "twenty": ">=2.56.0" }`.
- When the provider reports an edited message, call `ingestMessages` again with the same `externalId`, the new `text` and `isEdited: true`: Twenty replaces the stored text and shows the message as edited. Without `isEdited`, re-ingesting a known `externalId` changes nothing. Requires `"engines": { "twenty": ">=2.74.0" }`.

## MCP Servers

Beta: MCP servers are not live yet. Workspaces cannot use their tools until the feature ships, so do not build a feature that depends on them.

To let the workspace's AI call a remote MCP server (Streamable HTTP) without syncing its data into Twenty, declare `defineMcpServer` with a snake_case `name` (lowercase letters, digits and underscores, starting with a letter, at most 32 characters; it prefixes the server's tool names), a `label` and an HTTP(S) `url`:

- To authenticate, set `connectionProviderUniversalIdentifier` to a connection provider of the same app; calls send that connection's access token as a Bearer token. Omit it for a public server. For a server that supports OAuth discovery, point it at an `oauth-discovery` provider with the server's URL as `resourceUrl`.
- The `url` cannot change in a later version while the same connection provider stays linked; change it together with a different `connectionProviderUniversalIdentifier`, or declare a new server with a new `universalIdentifier`.
- Workspaces can deactivate a server and a later app version keeps that choice. Requires `"engines": { "twenty": ">=2.53.0" }`.

## Post-Install Hooks

Use `definePostInstallLogicFunction` for records that must exist on install — views, roles, or seeded reference data. Ship workflows with `defineWorkflow` (see `workflows.md`). Do not implement this as runtime first-run code.

Post-install hook files live alongside other logic functions (typically `src/logic-functions/<name>.post-install.ts`). Kebab-case filename, one export per file.

Hooks must be idempotent: find by stable identifier before creating, update if it exists, never duplicate. Treat a not-found from a single-record query as "needs create."

Do not write fields Twenty computes elsewhere (workflow `statuses` is computed from version status — see `workflows.md`).

Dev sync skips install hooks. Invoke locally:

```bash
twenty app exec
```

Run again after rebuilding to verify idempotency.

Handlers receive `PostInstallPayload` (`{ previousVersion?: string; newVersion: string; hasPendingPermissions?: boolean }`). `hasPendingPermissions` is `true` when an upgrade requests wider access than the workspace has approved: the hook runs with the previous access, so skip the work that needs the new access and do it in the permissions approval hook below.

## Permissions Approval Hook

Use `definePermissionsApprovalLogicFunction` for work that needs access an upgrade requested but the workspace has not approved yet, such as a backfill over an object the app could not read before. It runs once a member approves the pending permissions, with that access in place.

Permissions approval hook files live alongside other logic functions (typically `src/logic-functions/permissions-approval.ts`). Kebab-case filename, one export per file.

It only runs after an approval: a fresh install, an upgrade with nothing pending and dev sync never run it, so keep the same work in the post-install hook for those cases. It always runs asynchronously with retries, and a failure never undoes the approval.

Handlers receive `PermissionsApprovalPayload` (`{ approvedVersion: string; approvedPermissions: ApprovedPermissions }`). `approvedPermissions` has the role manifest shape (`recordsPermissions.canReadAllRecords`…, `recordsPermissions.objects` keyed by `objectUniversalIdentifier`, `canAccessAllTools`…, `applicationPermissions` keyed by `applicationUniversalIdentifier`, `permissionFlagUniversalIdentifiers`), where `true` marks access the approval added; see the format at https://docs.twenty.com/developers/extend/apps/config/install-hooks#permissions-approval-hook. Several pending upgrades can be approved at once, so branch on `approvedPermissions` rather than on versions and keep the hook idempotent.

To check whether approval added access to all inbox channels, read `approvedPermissions.canAccessAllInboxChannels`.

Invoke locally:

```bash
twenty app exec --permissions-approval
```

## Uninstall Hook

Use `defineUninstallLogicFunction` for best-effort cleanup of external resources when the app is uninstalled (deprovision API resources, delete remaining bots, revoke webhooks). Failures are logged and never block the uninstall.

Uninstall hook files live alongside other logic functions (typically `src/logic-functions/uninstall.ts`). Kebab-case filename, one export per file.

The hook runs before the app's metadata, data, and code are removed, so handlers can still query the app's objects and records. Handlers receive `UninstallPayload` (`{ version?: string }`).

## Health Check

Use `defineHealthCheck` to report whether the app is actually able to run. It covers what only the app can know: a key that is present but revoked, an account on the wrong plan, a webhook that was never registered. A required variable nobody filled in is already covered by `isRequired` and needs no code.

Health check files live alongside other logic functions (typically `src/logic-functions/health-check.ts`). An app declares one function with `defineHealthCheck`; a second declaration fails the build. Omit `runOnUserPreferences` or set it to `false` for a workspace check. Set it to `true` for a member check on Apps preferences instead; the check then does not run on workspace app settings.

`defineHealthCheck` takes `universalIdentifier` and `handler`. The handler runs server-side, so it reads secret variables like any other logic function. A workspace handler takes no arguments.

A member check reports each member's own setup, such as their own connection. It runs when a member opens the app on their Apps preferences page, as that member, and only that member sees the banner. With `runOnUserPreferences: true`, the handler requires `{ userWorkspaceId: string }` from the authenticated session: `handler: async ({ userWorkspaceId }) => ...`. User-scoped variables hold that member's values. Pass `userWorkspaceId` to `listConnections({ scope: 'USER', userWorkspaceId })` so it returns that member's connections only; a connection whose token refresh fails is left out, so return a `WARNING` ("connect your account") when the list is empty. An action with no `location` lands on the app's General tab of that page. That page is not enabled in every workspace yet, so a member check does not run everywhere. Requires `"engines": { "twenty": ">=2.55.0" }`.

The handler returns `ApplicationHealthCheckResult`, a discriminated union:

- `{ status: 'OK' }`
- `{ status: 'SUCCESS' | 'INFO' | 'WARNING' | 'ERROR' | 'NEUTRAL'; title: string; description?: string; action?: { label: string; location?: string } }`

The statuses come from `ApplicationHealthStatus`, exported from `twenty-sdk/define`, so `ApplicationHealthStatus.WARNING` and `'WARNING'` are interchangeable. `UNKNOWN` belongs to Twenty and an app cannot report it.

`title` and the optional `description` are the two lines of a banner on the app's settings page. `action` renders a button labelled `label` that redirects to `location`: a path inside Twenty such as `/settings/billing`, optionally with a hash to select a tab, or a hash alone such as `#variables` to move to a tab of the app's own settings page; omitting it lands on the app's Variables tab, or on its first settings menu item when the app declares no variables. The button is omitted when the location leaves Twenty, and when there is no location and neither of those to fall back to.

Twenty runs the check when the app's settings page opens and shows the result. Nothing is stored. A check that throws, times out, or returns a shape Twenty cannot read is treated as unknown, never as an error, and no banner is shown.
