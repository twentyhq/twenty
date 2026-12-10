# Design doc: apps running workflows as a workspace member (`RUN_AS_WORKSPACE_MEMBER`)

## Problem

A workflow triggered by an app event (e.g. **LinkedIn Message Received**) runs with the **application** auth context. Message `text` / `subject` are restricted to the owner of the message channel, so a `Search Records` step on `message` returns `FIELD_RESTRICTED_ADDITIONAL_PERMISSIONS_REQUIRED` instead of the content, and every downstream step (AI answer, send message) fails.

```mermaid
sequenceDiagram
  participant LF as LinkedIn logic function
  participant Core as emitAppEvent (core)
  participant WF as Workflow run
  LF->>Core: emitEvent(messageReceived) [app token, no user]
  Core->>WF: run, createdBy = WORKFLOW, no member
  WF->>WF: Search message → auth = application
  Note over WF: text = FIELD_RESTRICTED_… ❌
```

The server already knows how to act as a member (`runAsWorkspaceMemberId` on `runAgent`, manual workflow runs via `buildMemberAuthContext`), but:
- nothing lets the **installer** consent to it — `runAgent` only checks that the caller holds an app token;
- app events have no way to carry a member.

## Proposal

1. **New permission flag** `RUN_AS_WORKSPACE_MEMBER`, requested by the app's role and approved by the user who installs the app.
2. **SDK**: `emitEvent` takes an optional `runAsUserWorkspaceId`. The emitting logic function resolves it itself (e.g. the owner of the connected account).
3. **Core**: if `runAsUserWorkspaceId` is set **and** the emitting app holds the flag, triggered workflows run with a **user auth context** for that member (the in-process equivalent of a user-workspace token) — exactly what a manual run by that member gets today.

```mermaid
sequenceDiagram
  participant LF as LinkedIn logic function
  participant Core as emitAppEvent (core)
  participant Q as WorkflowTriggerJob
  participant WF as Workflow run
  LF->>LF: getConnection(connectedAccountId).userWorkspaceId
  LF->>Core: emitEvent({..., runAsUserWorkspaceId})
  Core->>Core: app role has RUN_AS_WORKSPACE_MEMBER? member in workspace?
  Core->>Q: jobData.runAsWorkspaceMemberId
  Q->>WF: createdBy = WORKFLOW + workspaceMemberId + context.applicationId
  WF->>WF: buildMemberAuthContext → user auth ✅
```

## API

### twenty-shared

```ts
// constants/PermissionFlagType.ts
RUN_AS_WORKSPACE_MEMBER = 'RUN_AS_WORKSPACE_MEMBER',

// constants/SystemPermissionFlag.ts — new stable universal identifier
RUN_AS_WORKSPACE_MEMBER: '<new uuid>',

// application/emitEventType.ts
export type EmitEventInput = EmitEventTarget & {
  properties?: Record<string, unknown>;
  id?: string;
  // Listeners run as this member; requires RUN_AS_WORKSPACE_MEMBER
  runAsUserWorkspaceId?: string;
};
```

Flag definition (`standard-permission-flag-definitions.constant.ts`): label **"Act on behalf of members"**, description *"Run automations triggered by this app with the permissions of a workspace member"*, icon from the icon dictionary. It is only meaningful on application roles: hidden from user/agent/API key role settings.

### twenty-sdk

```ts
// app role
defineApplicationRole({
  ...,
  permissionFlagUniversalIdentifiers: [
    SystemPermissionFlag.UPLOAD_FILE,
    SystemPermissionFlag.RUN_AS_WORKSPACE_MEMBER,
  ],
});

// logic function
await emitEvent({
  eventUniversalIdentifier,
  id,
  properties,
  runAsUserWorkspaceId,
});
```

`emitEvent` just forwards the field in the `EmitAppEventInput` GraphQL input. Nothing new in the manifest: the flag goes through the existing role → install consent flow (`SettingsApplicationPendingPermissionsSection`), so the installer sees and approves it like any other flag. An app update that adds the flag lands as a pending permission until approved.

### Core (twenty-server)

| Where | Change |
|---|---|
| `EmitAppEventInput` | `@IsUUID() @IsOptional() runAsUserWorkspaceId?: string` |
| `ApplicationEventEmitterService.emit` | If set: assert the **emitting** app's role has `RUN_AS_WORKSPACE_MEMBER`, resolve the `userWorkspace` → `workspaceMemberId` in this workspace. Otherwise throw `RUN_AS_WORKSPACE_MEMBER_NOT_ALLOWED` / `_NOT_FOUND` (the emit fails, we never silently fall back to the app context). Pass `runAs` to the listeners **next to** the occurrence, not inside `properties`. |
| `WorkflowAppEventTriggerWorkspaceService` → `WorkflowTriggerJobData` | `runAs?: { workspaceMemberId; grantedByApplicationId }` |
| `WorkflowTriggerJob` | `buildCreatedByFromWorkflow({ workflow, applicationId: grantedByApplicationId, workspaceMemberId })` → `createdBy = { source: WORKFLOW, workspaceMemberId, context: { workflowId, applicationId } }` |
| `WorkflowExecutionContextService.buildExecutionContext` | `isActingOnBehalfOfUser` also true when `source === WORKFLOW`, `workspaceMemberId` is set, and the app in `context.applicationId` **still** holds the flag (re-checked from cache at each step, so revoking it stops in-flight runs). Reuses `buildMemberAuthContext` as is. |
| `AgentRunService.assertCanRunAsWorkspaceMemberOrThrow` | Also require the flag, so `runAgent({ runAsWorkspaceMemberId })` follows the same consent. |

```ts
const isActingOnBehalfOfUser =
  isDefined(workflowRun.createdBy.workspaceMemberId) &&
  (workflowRun.createdBy.source === FieldActorSource.MANUAL ||
    (workflowRun.createdBy.source === FieldActorSource.WORKFLOW &&
      hasApplicationRunAsPermission({
        applicationId: workflowRun.createdBy.context.applicationId,
        ...caches,
      })));
```

Effective permissions = what a manual run by that member gets today (member's role, scoped by the workflow's application). The member removed from the workspace → `getWorkspaceMemberOrThrow` fails the run, as for manual runs.

## Example: LinkedIn `messageReceived`

```ts
// src/roles/default-function.role.ts
permissionFlagUniversalIdentifiers: [
  SystemPermissionFlag.UPLOAD_FILE,
  SystemPermissionFlag.RUN_AS_WORKSPACE_MEMBER,
],
```

```ts
// src/logic-functions/utils/emit-linkedin-message-received-events.util.ts
export const emitLinkedinMessageReceivedEvents = async ({
  connectedAccountId,
  accountProfileUrl,
  receivedMessages,
  ingestedMessages,
}: EmitLinkedinMessageReceivedEventsInput): Promise<void> => {
  // The message owner is the only member allowed to read its content
  const { userWorkspaceId } = await getConnection(connectedAccountId);

  for (const receivedMessage of receivedMessages) {
    // ...unchanged
    await emitEvent({
      eventUniversalIdentifier: LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
      id: `linkedin-message-received.${connectedAccountId}.${ingestedMessage.messageId}`,
      properties: { connectedAccountId, accountProfileUrl, /* ... */ },
      runAsUserWorkspaceId: userWorkspaceId,
    });
  }
};
```

"Automatic linkedin answer" then runs as the account owner: `Search Records` returns `text` / `subject`, `Generate answer` gets the content, `Send LinkedIn Message` sends from that member's account.

## Out of scope / open questions

- **Logic function and agent listeners** of app events keep the application context in v1; only workflows honor `runAs`.
- **Run attribution in the UI**: the run shows "Workflow"; should it show "on behalf of <member>"? (`createdBy.workspaceMemberId` is there.)
- **Existing `runAgent` callers** using `runAsWorkspaceMemberId` without the flag break once it is enforced → add the flag to first-party apps in the same release.
- **Naming**: `runAsUserWorkspaceId` (what apps hold, via `AppConnection.userWorkspaceId`) vs `runAsWorkspaceMemberId` (what `runAgent` takes). Proposal: user workspace on the SDK surface, member internally.
