# Changelog

All notable changes to the [Twenty SDK](https://www.npmjs.com/package/twenty-sdk) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this package adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **`triggers` on `defineLogicFunction`.** Lists what starts the function, like `triggers` on `defineAgent`: schedules (`CRON`), record events or events of your app (`EVENT`) and HTTP routes (`ROUTE`). A function or an agent can have up to 20 triggers, including several of the same type. A workspace can pause the triggers your app ships, and a sync keeps that choice. See [Triggers](https://docs.twenty.com/developers/extend/apps/logic/triggers). Requires Twenty 2.78.

- **`creditsUsedMicro` is optional on `chargeCredits` for a declared operation.** `chargeCredits({ operation: 'recordMeeting', quantity: 12 })` charges the amount per unit set for the operation under **Operation credits**, in the **Config** tab of your app in **Settings > Developers > Apps**. A workspace keeps the amount it installed your app with. Sending `creditsUsedMicro` still charges that amount instead, and it stays required without `operation`. A charge with no amount sent and none set is refused and logged. Requires Twenty 2.75.

- **Visibility rules written as text or with `ruleExpression` for tabs, widgets, navigation menu items and view fields.** Write `conditionalAvailability: 'currentRecord.stage == "PROPOSAL"'` or `eq(field('currentRecord.stage'), 'PROPOSAL')`. `ruleExpression` now also has the array functions visibility rules use, such as `everyEquals` and `someDefined`. View fields now accept `conditionalAvailability`, and `twenty app pull` writes these rules as text. Requires Twenty 2.75.

- **`getBillingSubscription()` in `twenty-sdk/billing`.** Returns the workspace's `planKey`, `isTrialing`, `seats` and `currentPeriodEnd`, or `null` when billing is off or the workspace has no subscription, so an app can shape its own pricing around the plan. It works from a logic function and from a front component, and throws when the server cannot be reached or does not answer within 5 seconds.

- **`assignInboxThread({ threadId, assigneeWorkspaceMemberId })` in `twenty-sdk/logic-function` and `twenty-sdk/front-component`.** Assigns a conversation to a member, reassigns it, or unassigns it with `null`, as a teammate would from the inbox. It runs like `attachRecordToInboxThread`: a member must be able to edit the conversation, and your application can act on one it wrote in or one its default role was granted. The assignee must be able to reply, or the call fails with `CHAT_THREAD_ASSIGNEE_CANNOT_REPLY` and changes nothing. Requires Twenty 2.73.

- **`getInitialViewUniversalIdentifier`, `getInitialViewFieldUniversalIdentifier` and `getIndexFieldUniversalIdentifier` in `twenty-sdk/define`.** They compute the identifier of an object's initial "All" view, of its columns and of the fields of an index from the application identifier, like the system view helpers already exported. `twenty app pull` writes identifiers it can derive this way as these calls, so a pulled workspace custom application can be applied to another workspace.

- **`uploadOrThrow` in `twenty-sdk/logic-function`.** Streams a `ReadableStream` to an upload URL, such as the one `createFileUpload` returns, over `node:http` without buffering the whole file in memory. It takes `body`, `sizeBytes`, `uploadUrl`, `contentType`, an optional `signal` and an optional `onProgress(uploadedBytes)` callback, and throws `UploadFailedError` (with `statusCode`) on a non-2xx answer. Apps that copied this helper (meet, call-recorder, companion, fathom, allo) can switch to it once they depend on this SDK version.

- **`response` on the dispatch a server route resolver returns.** Set it to a `Response` and Twenty sends it to the caller in place of `{ queued: true }` once the target is queued, for providers that reject an acknowledgement body they do not recognize. Give it a `2xx` status. Requires Twenty 2.73.

- **`logoUrl` on the connections returned by `listConnections` and `getConnection`.** The absolute URL of the connection provider's `logo`, or `null` when the provider declares none. Both calls now always request it, so from this SDK version `listConnections` and `getConnection` require Twenty 2.72.

- **`useToolCallApproval()` in `twenty-sdk/front-component`.** A tool's front component now draws the whole approval card, buttons included, and answers with `approve(arguments?)` or `reject()`. `canAnswer` and `pendingDecision` drive the buttons' disabled and loading states. Use `ApprovalCard` from `twenty-ui/components/feedback` to match the built-in cards. Once the call is decided, the chat shows the decision, the arguments and any feedback or error instead of the component, and the tool's result stays in the agent's reply. Requires Twenty 2.67.

- **`allowedOutboundHosts` on `defineApplication`.** Lists the hosts an app's logic functions may connect to, as lowercase hostnames or `*.` subdomain patterns. Once set, connections, DNS queries and UDP to anything else fail with `ERR_OUTBOUND_HOST_NOT_ALLOWED`; Twenty itself stays reachable. Leaving it out keeps outbound traffic unrestricted. Requires Twenty 2.66.

- **`spreadMs` on `cronTriggerSettings`.** Each workspace runs the cron at its own stable offset in `[0, spreadMs)`, whole minutes, instead of every install firing at the same minute. It shifts the cron's phase, not its frequency. `spreadMs` is an integer between 2 minutes and 24 hours. Requires Twenty 2.64.

- **`limiter` on `enqueueJobs`.** `limiter: { max, durationMs }` spaces the runs of a call `durationMs / max` apart, sharing one schedule with every call for the same function and values in the workspace. It cannot be combined with `delayMs`. Requires Twenty 2.64.

- **`scheduledAt` on the jobs returned by `enqueueJobs` and `getJobs`.** When the job first became eligible to run, in epoch milliseconds. It never changes after the job is accepted. Both calls now always request it, so from this SDK version `enqueueJobs` and `getJobs` require Twenty 2.64.

- **`onJobFailure` on `defineLogicFunction`.** Declare it next to `handler` and Twenty calls it, as its own queued job, when a queued run of the function fails and will not be retried: an uncaught error, a timeout, `RetryableLogicFunctionError` past `maxRetries`, a platform error once the job has no attempts left, or a worker process crashing twice while running it. It receives a `LogicFunctionJobFailure` with the original `payload`, the `error` (`type`, `message`) and the `job` (`id`, `attemptsMade`). It does not run for executions outside the job queue, or when `onJobFailure` itself fails. Requires Twenty 2.63.

- **`retryLimit` on `defineLogicFunction`.** Sets the queue retry limit (0 to 10) for every queued run of the function, whether started by `enqueueJobs`, cron, a database event or a server route. A `retryLimit` passed to `enqueueJobs` still overrides it for that call. Requires Twenty 2.63.

- **Date functions in rule expressions: `dateDiff`, `dateAdd`, `dateTrunc` and `datePart`.** They take a unit (`'MINUTE'`, `'HOUR'`, `'DAY'`, `'WEEK'`, `'MONTH'`, `'QUARTER'` or `'YEAR'`) or, for `datePart`, a part (`'YEAR'`, `'QUARTER'`, `'MONTH'`, `'WEEK'`, `'DAY'`, `'DAY_OF_WEEK'`, `'HOUR'` or `'MINUTE'`), read dates in UTC, and are available as `ruleExpression.dateDiff(...)` and so on. Minutes and hours are elapsed time; longer units count calendar days and months.

### Deprecated

- **`cronTriggerSettings`, `eventTriggerSettings`, `databaseEventTriggerSettings` and `httpRouteTriggerSettings` on `defineLogicFunction`.** Use `triggers` instead, and remove the old setting in the same change, or the function runs twice. The old settings keep working, and the build now warns when a function uses one. Keep them while your app supports servers older than Twenty 2.78. See [Deprecated settings on a logic function](https://docs.twenty.com/developers/extend/apps/logic/triggers#deprecated-settings-on-a-logic-function).

- **`DATABASE_EVENT` triggers on `defineAgent` now warn at build.** Use an `EVENT` trigger with `on: 'recordEvent'` instead. They keep working.

- **Forms the docs already called deprecated are now marked `@deprecated`.** They keep working: `defineSettingsFrontComponent` (use `defineSettingsMenuItem`), `isUnique` on a field (use `defineIndex`) and `conditionalDisplay` on a widget (use `conditionalAvailability`). `openRecordIn` on a view is marked too: it is no longer read, set it on the object instead.

- **References written as `{ universalIdentifier }` on connection providers, messaging providers and MCP servers.** Write them as a universal identifier instead, like every other reference in an app: `identifyAccountLogicFunctionUniversalIdentifier`, `onConnectLogicFunctionUniversalIdentifier`, `onDisconnectLogicFunctionUniversalIdentifier`, `custom.authorizeLogicFunctionUniversalIdentifier` and `custom.callbackLogicFunctionUniversalIdentifier` on `defineConnectionProvider`; `connectionProviderUniversalIdentifier`, `sendMessageLogicFunctionUniversalIdentifier` and `markThreadAsReadLogicFunctionUniversalIdentifier` on `defineMessagingProvider`; `connectionProviderUniversalIdentifier` on `defineMcpServer`. The object form (`onConnectLogicFunction: { universalIdentifier }` and so on) keeps working and is marked `@deprecated`. When both are set, the universal identifier wins. The CLI writes both forms into the built manifest, so an app using the new spelling still syncs to a server older than 2.63.

- **The `payloads` argument of `enqueueJobs` and the `jobIds` field of its result are now marked `@deprecated`.** They keep working. Use the `jobs` argument and the `jobs` result field instead. `enqueueJob` was already marked.

### Changed

- **`defineWorkflow` rejects a filter condition that isn't a variable.** A `stepOutputKey` in an if/else or filter step, or in a database or app event trigger filter, must be a lone `{{ }}` reference such as `{{stepId.isGoogle}}` or `{{trigger.properties.after.city}}`: plain text was compared as that text, so the condition never ran as written. Trigger filter variables must also exist in the trigger's output. The build fails with a message naming the variable to use.

- **A tool's front component must answer approvals with `ApprovalCard` and `useToolCallApproval()`.** The agent can ask for approval of any tool, and the chat then shows the tool's front component in place of its own card. A tool's front component whose code does not use both `ApprovalCard` and `useToolCallApproval()` gets a build warning; importing them is not enough. `twenty app publish` then fails, and Twenty refuses to install the package. Packages built with an earlier CLI are not checked.

- **`INBOX_ASSISTANT_MENTION` now writes a canonical assistant reference instead of plain `@Ada` text.** The inbox keeps the saved label and assistant identity when rendering the message. Existing plain text is unchanged. This does not change assistant participation or reply selection for application messages.

### Breaking Changes

- **`SidePanelPages.AgentCoreTriggerType` and `SidePanelPages.AgentCoreTrigger` are now `TriggerType` and `Trigger`.** These side panel pages now open the triggers of a logic function too.

- **Twenty 2.78 refuses to sync an app with an invalid trigger.** An invalid cron pattern, an unknown event, a route path that can never match, or two routes with the same method and path now fail the sync. The errors are reported under `trigger`, no longer under `logicFunction` or `agent`.

- **From Twenty 2.78, syncing the workspace Custom application deletes the triggers missing from its manifest.** This includes triggers added in Twenty or through the API. Run `twenty app pull` before you apply: it writes an agent's triggers to its file, and names each trigger of a logic function you have to add to the function's `triggers` yourself.

- **Triggers left the logic function and agent types of the metadata API in Twenty 2.78.** `cronTriggerSettings`, `databaseEventTriggerSettings` and `httpRouteTriggerSettings` are gone from the logic function output and inputs, and `triggers` from the agent ones. Use the `triggers` query and the `createTrigger`, `updateTrigger` and `deleteTrigger` mutations.

- **`defineRole` writes `canAccessAllInboxChannels` as you set it, no longer copied to `canAccessAllAgentChatChannels`.** Servers older than Twenty 2.74 only read the old key, so an app built with this version gets no access to all inbox channels there. `canAccessAllAgentChatChannels` still works, with a deprecation warning, and `canAccessAllInboxChannels` wins when a role sets both. `PermissionsApprovalPayload` now carries only `canAccessAllInboxChannels`.

- **Visibility rules on tabs, widgets, navigation menu items and view fields no longer take a `ConditionalEvaluationNode` tree.** Write the same rule as text or with `ruleExpression`, for example `conditionalAvailability: 'device == "DESKTOP"'`. Twenty 2.75 ignores a tree sent in a manifest.

- **`setToolCallArguments` and `SetToolCallArgumentsFunction` are removed, and Twenty no longer draws Approve and Reject around a tool's front component.** Render the buttons in the component and pass the final arguments to `approve({ ...toolCall.input, ...changes })` from `useToolCallApproval()`.

- **An OAuth connection provider's client secret no longer reaches logic functions.** The server variable named by `clientSecretVariable` is now undefined in `process.env`; Twenty still uses it to exchange and refresh tokens, and the variable named by `clientIdVariable` is still passed. An app that read its client secret in code must stop doing so, and must not treat the missing value as a reason to skip a check such as webhook signature verification. This is server behaviour, so it applies to every version of an app as soon as its server is upgraded.

- **Date comparisons in rule expressions now compare values rather than timestamp spellings.** `==` and `!=` compare a date with a date-time by UTC calendar day; two date-times compare as instants for equality and ordering, including equivalent offsets and fractional-second precision. Existing rules and trigger conditions that relied on strict string equality or lexicographic timestamp ordering can change result.

- **`ruleExpression.daysSince` is removed; use `ruleExpression.dateDiff(field, ruleExpression.now, 'DAY')`.** `dateDiff` gives the same whole UTC days, and also minutes, hours, weeks, months, quarters or years. `daysSince` is also removed from string expressions. Update existing rules to `dateDiff(date, now, 'DAY')` before upgrading.

- **`STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS` no longer includes `workflowVersion`.** Workflow versions live in Twenty's core workflow store, and Twenty 2.60 drops the legacy workspace `workflowVersion` object from every workspace, along with `workflowRun.workflowVersion`, `timelineActivity.targetWorkflowVersion` and any other relation field that points at it. Remove references to the identifier, including relation fields that target it.

- **`STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS` no longer includes `workflow` or `workflowAutomatedTrigger`.** Workflows live in Twenty's core workflow store, and Twenty 2.58 drops these legacy workspace objects from every workspace, along with any relation fields that point at them. Remove references to both identifiers, including relation fields that target them. To ship a workflow with your app, declare it with `defineWorkflow()`.

- **`MetadataApiClient.uploadFile` in `twenty-client-sdk` takes one object and no longer accepts a content type.** The file now goes straight to Twenty's file storage (the API issues an upload target, the client sends the bytes there, then the API confirms the upload) instead of being streamed through the GraphQL API, and the MIME type is detected from the bytes on completion. Update every call:

  ```diff
  - const uploaded = await metadataClient.uploadFile(
  -   fileBuffer,
  -   'invoice.pdf',
  -   'application/pdf',
  -   FIELD_UNIVERSAL_IDENTIFIER,
  - );
  + const uploaded = await metadataClient.uploadFile({
  +   fileBuffer,
  +   filename: 'invoice.pdf',
  +   fieldMetadataUniversalIdentifier: FIELD_UNIVERSAL_IDENTIFIER,
  + });
  ```

  The returned `{ id, path, size, createdAt, url }` is unchanged. `uploadFile` now requires a Twenty server that exposes the `createFileUpload` and `completeFileUpload` mutations.

### Removed

- **`defineInstalledApplication` and `InstalledApplicationManifest` in `twenty-sdk/define`.** This alpha helper shipped in 2.76 and 2.77 behind a feature flag. Delete the files in `src/installed-applications` when you upgrade.

- **The per-file multipart fallback in `twenty app deploy` and `twenty app dev`.** Application files are only uploaded straight to file storage now (`createApplicationFileUploads`, PUT, `completeApplicationFileUploads`). The CLI no longer falls back to the `uploadApplicationFile` mutation on a server that lacks the batch mutations, so deploying to a server older than the direct upload fails instead of degrading.

### Added

- **`type: 'api-key'` connection providers.** `defineConnectionProvider({ type: 'api-key' })` takes no config block: on **Add connection** the member pastes a key, Twenty stores it encrypted on the connection and `getConnection` returns it as `accessToken` (`providerType: 'api-key'`). Declare `identifyAccountLogicFunction` to check the key and name the connection: it runs with the key before anything is saved, and a throw rejects the key. Requires Twenty 2.59.0.
- **`archiveInboxThread({ threadId, workspaceMemberIds })` archives a conversation your application wrote for the members you name**, as if each had archived it from their inbox. Use it when the work behind a message got done elsewhere, such as an email sent from Gmail. A new message in the conversation brings it back. Leave out `workspaceMemberIds` to mark the conversation done in its channel instead.
- **Message attachments in `twenty-sdk/logic-function`.** `uploadMessageAttachment({ filename, content })` uploads a file for a message and returns `{ fileId, label }`, which `ingestMessages` takes in a message's `attachments`. Twenty stores each file as an attachment record on the message. Attachments are added only while the message has none, so a later delivery can add them but never replaces them, and each `IngestedMessage` now reports `hasAttachments` so a redelivery can skip downloading them again. An uploaded file that no message ends up holding is kept, so upload only for messages without attachments. Uploading needs the `UPLOAD_FILE` permission flag on the app's role. `ingestMessages` itself now reads `hasAttachments`, so every call needs a Twenty server with message attachments, not only uploads.
- **`sendInboxMessage` in `twenty-sdk/front-component`.** A front component can post in members' inbox without a logic function in between. The message is still from your app; the call carries the component's token, so the member looking at the page needs the AI permission too, and an expired token is refreshed once before the call is retried. Open the conversation with `navigate`:

  ```tsx
  import {
    AppPath,
    navigate,
    sendInboxMessage,
  } from 'twenty-sdk/front-component';

  const { threadId } = await sendInboxMessage(message);

  await navigate(AppPath.AiChatInbox, { threadId });
  ```

- **Inbox mention helpers in `twenty-sdk/logic-function` and `twenty-sdk/front-component`.** `inboxMention({ workspaceMemberId })` and `inboxReferenceRecord({ objectNameSingular, recordId })` write the tokens the inbox renders as chips, labeled like the composer labels them: the member's full name, or the record's label identifier. `INBOX_ASSISTANT_MENTION` is the composer's mention of the assistant.

  ```ts
  import { inboxMention } from 'twenty-sdk/logic-function';

  const text = `${await inboxMention({ workspaceMemberId })}, the report is ready.`;
  ```

- **`attachRecordToInboxThread` and `detachRecordFromInboxThread` in `twenty-sdk/logic-function` and `twenty-sdk/front-component`.** Link a conversation to a person, company, opportunity or custom object record, or remove the link. Both are idempotent and run like the default API clients: a member must be able to edit the conversation, and your application can act on a conversation it wrote in or one its default role was granted. The record must be readable with the same access.

  ```ts
  import { attachRecordToInboxThread } from 'twenty-sdk/logic-function';

  await attachRecordToInboxThread({
    threadId,
    objectNameSingular: 'company',
    recordId: company.id,
  });
  ```

- **`useSelectedRecordsFilter` in `twenty-sdk/front-component`.** Returns a record filter matching exactly the records the user selected, or `null` when there is no selection context. Under Select all, `useSelectedRecordIds()` is empty because the selection is defined by the view's filters, search and unticked rows; query the records with this filter, or pass it to a logic function. Twenty servers that predate it return `null`.

  ```tsx
  import { useSelectedRecordsFilter } from 'twenty-sdk/front-component';

  const selectedRecordsFilter = useSelectedRecordsFilter();
  ```

- **`enqueueJobs` in `twenty-sdk/logic-function`.** Enqueues one run per payload of a single logic function in one call (up to 200 payloads per batch). `retryLimit` and `delayMs` apply to every run in the batch.

  ```ts
  import { enqueueJobs } from 'twenty-sdk/logic-function';

  await enqueueJobs({
    logicFunctionUniversalIdentifier: PROCESS_BATCH,
    payloads: batches.map((batch, batchIndex) => ({ batchIndex })),
  });
  ```

- **`useSelectedObjectMetadata` in `twenty-sdk/front-component`.** Returns the `id`, `nameSingular` and `namePlural` of the object a front component runs against, such as the object of the current record page, or `null` when there is none. Twenty servers that predate it also return `null`. The return type is exported as `FrontComponentSelectedObjectMetadata`.

  ```tsx
  import { useSelectedObjectMetadata } from 'twenty-sdk/front-component';

  const objectMetadata = useSelectedObjectMetadata();
  ```

- **`eventTriggerSettings` for logic functions and `EVENT` triggers for agents.** With `on: 'recordEvent'`, a trigger names an object, an action and `watchedFieldUniversalIdentifiers` instead of an event name and field names, plus an optional `condition`: a rule expression the record must meet, where `previous.<field>` reads it before an update. The build fails on an unknown object or field, or a condition reading a field the object does not have. These settings need a Twenty server that knows them; to deploy to an older server, keep `databaseEventTriggerSettings`.

  ```ts
  eventTriggerSettings: {
    on: 'recordEvent',
    objectUniversalIdentifier: OPPORTUNITY.universalIdentifier,
    action: 'updated',
    watchedFieldUniversalIdentifiers: [OPPORTUNITY.fields.stage.universalIdentifier],
    condition: "stage == 'CUSTOMER' and previous.stage != 'CUSTOMER'",
  },
  ```

- **`SystemPermissionFlag.USER_APPS` and `SystemPermissionFlag.WORKSPACE_APPS` in `twenty-sdk/define`.** The SDK names of the User Apps and Workspace Apps permission flags, with the same universal identifiers as `CONNECTED_ACCOUNTS` and `APPLICATIONS`. They are left out of `Object.keys`, `Object.values` and `Object.entries`, which list the same 26 names as before, so code that enumerates or filters the flags behaves as before. Only the SDK names change: the API keeps reporting these flags as `CONNECTED_ACCOUNTS` and `APPLICATIONS`, for example in `currentUserWorkspace.permissionFlags` and in command menu expressions.

### Deprecated

- **`databaseEventTriggerSettings` on logic functions and `DATABASE_EVENT` triggers on agents.** Use `eventTriggerSettings` and `EVENT` triggers with `on: 'recordEvent'` instead. The old forms keep working for one more release.

- **`enqueueJob` in `twenty-sdk/logic-function`.** Use `enqueueJobs` with a one-element `payloads` list instead. `enqueueJob` keeps working for now and will be removed in a future major version.

- **`SystemPermissionFlag.CONNECTED_ACCOUNTS` and `SystemPermissionFlag.APPLICATIONS` in `twenty-sdk/define`.** Use `USER_APPS` and `WORKSPACE_APPS` instead. The old names keep working and stay the ones `Object.keys` and `Object.entries` return. In logic functions and front components the new names resolve only when bundled with the `twenty` CLI 2.54 or later.

### Changed

- **A member mentioned in an inbox message is now notified.** `sendInboxMessage` and the Send to Inbox workflow step read the mentions `inboxMention` writes in `text`: each mentioned member gets the conversation in their inbox, unread, with a mention to resolve, without being listed in `workspaceMemberIds`, and the member who owns the conversation can be mentioned too. A mentioned member who cannot have the conversation is skipped, and the message is still written. Mentions are read when the message is written, so once it is, sending it again with the same keys notifies no one; mentions in code or with escaped brackets never notify.
- **`uploadMessageAttachment` sends `content` without copying it.** The bytes go to storage as they are, so uploading a file no longer holds a second copy of it in memory. `MetadataApiClient.uploadFile` in `twenty-client-sdk` now takes any `Uint8Array` as `fileBuffer`; a `Buffer` still works.
- **`sendInboxMessage` runs like the default API clients.** It now sends through `MetadataApiClient`, so in a logic function it acts as the person who triggered the run, who then needs the AI permission, and as your application only when nobody did; it used to always use the application's access. A GraphQL error now rejects with the server's message instead of `sendInboxMessage() failed: ...`. Its input and result are unchanged.
- **`twenty app deploy` sends the tarball straight to file storage.** The CLI reserves an upload with `createFileUpload`, PUTs the archive to storage and registers it with `completeAppTarballUpload`, so the tarball no longer transits through the API process. Deploying to a server that predates these mutations fails instead of falling back to the multipart `uploadAppTarball` mutation.
- **`twenty-client-sdk` should now be a dev dependency too.** Although app code imports it (`CoreApiClient`, `MetadataApiClient`, `RestApiClient`), Twenty provides it at runtime — logic functions get it from a generated SDK layer and front components resolve it from server-served modules — so the installed copy is only needed for typechecking and the deploy-time build. Newly scaffolded apps now place it under `devDependencies`. Moving it is recommended (not required: the server already strips it from the deployed runtime), and keeps the installed app leaner:

  ```diff
    "dependencies": {
  -   "twenty-client-sdk": "^2.13.0"
    },
    "devDependencies": {
  +   "twenty-client-sdk": "^2.13.0"
    }
  ```

  `twenty build` now also emits a warning when `twenty-client-sdk` is still listed under `dependencies`.

- **`defineRole` and `defineApplicationRole` keep each permission flag once in `permissionFlagUniversalIdentifiers`.** A flag listed twice, for example under its deprecated and new `SystemPermissionFlag` names, is sent once. Syncing a role with a repeated flag used to fail on the server.

- **`twenty app pull` names permission flags after the app's installed `twenty-sdk`.** Role files get `SystemPermissionFlag.USER_APPS` and `SystemPermissionFlag.WORKSPACE_APPS` with `twenty-sdk` 2.54 or later, and `CONNECTED_ACCOUNTS` and `APPLICATIONS` with earlier versions. A flag the installed `SystemPermissionFlag` lacks is written as its universal identifier string.

- **`twenty app build` and `twenty app dev` keep non-enumerable `twenty-sdk/define` constants in logic function and front component bundles,** so `SystemPermissionFlag.USER_APPS` and `WORKSPACE_APPS` resolve at runtime. Agent role errors also name system permission flags after the app's installed `twenty-sdk`.

## [2.8.0]

### Breaking Changes

- **`twenty-sdk` must now be a dev dependency.** It ships the `twenty` CLI and the build/scaffolding tooling, which only run at development and build time — it is never imported by a published app's runtime. Newly scaffolded apps already place it under `devDependencies`. Apps created before `2.8.0` must move it when upgrading:

  ```diff
    "dependencies": {
      "twenty-client-sdk": "^2.8.0"
  -   "twenty-sdk": "^2.8.0"
    },
    "devDependencies": {
  +   "twenty-sdk": "^2.8.0"
    }
  ```

  Then reinstall with `rm -rf node_modules && yarn install`. `twenty-client-sdk` stays under `dependencies` because app code imports it at runtime.

  `twenty build` now emits a warning when `twenty-sdk` is still listed under `dependencies`, so existing apps are flagged automatically.
