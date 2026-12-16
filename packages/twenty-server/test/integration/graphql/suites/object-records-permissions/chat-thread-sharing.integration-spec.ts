import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { deleteOneOperationFactory } from 'test/integration/graphql/utils/delete-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { restoreOneOperationFactory } from 'test/integration/graphql/utils/restore-one-operation-factory.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { runWithReadOnlyChatPermission } from 'test/integration/ai/utils/run-with-read-only-chat-permission.util';
import { addParticipantsThroughApi } from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { listInboxThreadIds } from 'test/integration/utils/list-inbox-thread-ids.util';
import { randomUUID } from 'node:crypto';
import { parse } from 'graphql';
import { type ObjectRecordDestroyEvent } from 'twenty-shared/database-events';
import { FeatureFlagKey, RecordShareAccessLevel } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type RecordEventPermissionsReadService } from 'src/engine/permissions/record-event-permissions-read.service';
import { type WorkspaceEventBatch } from 'src/engine/workspace-event-emitter/types/workspace-event-batch.type';
import { computeEventName } from 'src/engine/workspace-event-emitter/utils/compute-event-name';

const getInboxThreadService = () =>
  getAppProviderByClassName<InboxThreadService>('InboxThreadService');

// Avoids loading the migration runner's ESM dependencies in Jest; the command gets the real service from the test app.
jest.mock(
  'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service',
  () => ({ WorkspaceMigrationValidateBuildAndRunService: class {} }),
);

const READ_THREAD =
  parse(`query ReadSharedThread($id: UUID!, $objectMetadataId: UUID!) {
  chatThread(id: $id) { id title }
  recordPermissions(targets: [{ objectMetadataId: $objectMetadataId, recordId: $id }]) { permissions { canRead canUpdate canDelete canSoftDelete } }
}`);
const findThreadObjectMetadataId = async (): Promise<string> => {
  const { flatObjectMetadataMaps } =
    await getAppProviderByClassName<WorkspaceCacheService>(
      'WorkspaceCacheService',
    ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['flatObjectMetadataMaps']);

  return flatObjectMetadataMaps.byUniversalIdentifier[
    STANDARD_OBJECTS.inboxThread.universalIdentifier
  ]!.id;
};
const readThread = async (
  id: string,
  token: string | null = APPLE_JANE_ADMIN_ACCESS_TOKEN,
) => {
  const objectMetadataId = await findThreadObjectMetadataId();

  return makeMetadataApiRequest(
    { query: READ_THREAD, variables: { id, objectMetadataId } },
    token,
  );
};
const updateThreadRecord = (
  threadId: string,
  data: Record<string, unknown>,
  token: string = APPLE_JANE_ADMIN_ACCESS_TOKEN,
) =>
  makeGraphqlApiRequest(
    updateOneOperationFactory({
      objectMetadataSingularName: 'inboxThread',
      gqlFields: 'id title deletedAt',
      recordId: threadId,
      data,
    }),
    token,
  );
const softDeleteThreadRecord = (
  threadId: string,
  token: string = APPLE_JANE_ADMIN_ACCESS_TOKEN,
) =>
  makeGraphqlApiRequest(
    deleteOneOperationFactory({
      objectMetadataSingularName: 'inboxThread',
      gqlFields: 'id deletedAt',
      recordId: threadId,
    }),
    token,
  );
const restoreThreadRecord = (
  threadId: string,
  token: string = APPLE_JANE_ADMIN_ACCESS_TOKEN,
) =>
  makeGraphqlApiRequest(
    restoreOneOperationFactory({
      objectMetadataSingularName: 'inboxThread',
      gqlFields: 'id deletedAt',
      recordId: threadId,
    }),
    token,
  );
const destroyThreadRecord = (
  threadId: string,
  token: string = APPLE_JANE_ADMIN_ACCESS_TOKEN,
) =>
  makeGraphqlApiRequest(
    destroyOneOperationFactory({
      objectMetadataSingularName: 'inboxThread',
      gqlFields: 'id',
      recordId: threadId,
    }),
    token,
  );
const readStoredThreadState = async (threadId: string) => {
  const rows: {
    title: string | null;
    deletedAt: Date | null;
  }[] = await global.testDataSource.query(
    `SELECT title, "deletedAt" FROM ${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}."inboxThread" WHERE id = $1`,
    [threadId],
  );
  return rows[0] ?? null;
};
const SET_SHARE =
  parse(`mutation SetThreadShare($target: RecordTargetInput!, $principal: RecordSharePrincipalInput!, $accessLevel: RecordShareAccessLevel!) {
  setRecordShare(target: $target, principal: $principal, accessLevel: $accessLevel) { canManageSharing }
}`);
const REMOVE_SHARE =
  parse(`mutation RemoveThreadShare($target: RecordTargetInput!, $principal: RecordSharePrincipalInput!) {
  removeRecordShare(target: $target, principal: $principal) { canManageSharing }
}`);
const SET_PRIVATE =
  parse(`mutation SetThreadPrivate($target: RecordTargetInput!, $isPrivate: Boolean!) {
  setRecordPrivate(target: $target, isPrivate: $isPrivate) { isPrivate }
}`);
const READ_SHARING =
  parse(`query ReadThreadSharing($target: RecordTargetInput!) {
  recordSharing(target: $target) { isShareable isPrivate shares { principalId } }
}`);

const setRecordSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

beforeAll(() => setRecordSharingEnabled(true));

afterAll(() => setRecordSharingEnabled(false));

describe('Conversation access through the authenticated API', () => {
  it('refuses to share a chat or make it private, even for its owner', async () => {
    const threadId = randomUUID();

    await getInboxThreadService().createThread({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      id: threadId,
      title: 'Chat that stays out of record sharing',
    });

    const target = {
      objectMetadataId: await findThreadObjectMetadataId(),
      recordId: threadId,
    };
    const principal = {
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    };

    try {
      for (const request of [
        {
          query: SET_SHARE,
          variables: {
            target,
            principal,
            accessLevel: RecordShareAccessLevel.READ_WRITE,
          },
        },
        { query: REMOVE_SHARE, variables: { target, principal } },
        { query: SET_PRIVATE, variables: { target, isPrivate: true } },
      ]) {
        const response = await makeMetadataApiRequest(request);

        expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
      }

      const sharing = await makeMetadataApiRequest({
        query: READ_SHARING,
        variables: { target },
      });

      expect(sharing.body.errors).toBeUndefined();
      expect(sharing.body.data.recordSharing).toMatchObject({
        isShareable: false,
        isPrivate: false,
        shares: [],
      });
      expect(
        (await readThread(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN)).body
          .errors[0].extensions.code,
      ).toBe('NOT_FOUND');
    } finally {
      await destroyInboxThread({ threadId });
    }
  });

  it('opens a chat read-only to a member whose role reads every chat, and closes it with the role permission', async () => {
    const threadId = randomUUID();
    const workspaceId = SEED_APPLE_WORKSPACE_ID;

    await getInboxThreadService().createThread({
      workspaceId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      id: threadId,
      title: 'Read-only chat',
    });

    const expectUnreadable = async () => {
      const unreadable = await readThread(
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(unreadable.body.errors[0].extensions.code).toBe('NOT_FOUND');
      expect(
        await listInboxThreadIds(APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).not.toContain(threadId);
    };

    try {
      const privateContext = 'Private setup enrichment and workspace identity';
      const chatService =
        getAppProviderByClassName<InboxService>('InboxService');

      await chatService.replaceOpeningTurn({
        workspaceId,
        threadId,
        context: privateContext,
      });

      const findContexts = (workspaceMemberId: string) =>
        chatService.getThreadContexts({
          workspaceId,
          threadId,
          workspaceMemberId,
        });

      expect(await findContexts(WORKSPACE_MEMBER_DATA_SEED_IDS.JANE)).toEqual([
        privateContext,
      ]);
      expect(await findContexts(WORKSPACE_MEMBER_DATA_SEED_IDS.JONY)).toEqual(
        [],
      );
      await expectUnreadable();

      await runWithReadOnlyChatPermission({
        workspaceId,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
        work: async () => {
          const readable = await readThread(
            threadId,
            APPLE_JONY_MEMBER_ACCESS_TOKEN,
          );

          expect(readable.body.errors).toBeUndefined();
          expect(readable.body.data.chatThread.id).toBe(threadId);
          expect(readable.body.data.recordPermissions[0]).toMatchObject({
            permissions: {
              canRead: true,
              canUpdate: false,
              canDelete: false,
              canSoftDelete: false,
            },
          });

          const storedBeforeViewerWrites =
            await readStoredThreadState(threadId);
          const viewerWrites = [
            await updateThreadRecord(
              threadId,
              { title: 'Unauthorized rename' },
              APPLE_JONY_MEMBER_ACCESS_TOKEN,
            ),
            await softDeleteThreadRecord(
              threadId,
              APPLE_JONY_MEMBER_ACCESS_TOKEN,
            ),
            await destroyThreadRecord(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
          ];

          for (const viewerWrite of viewerWrites) {
            expect(viewerWrite.body.errors).toBeDefined();
          }
          expect(await readStoredThreadState(threadId)).toEqual(
            storedBeforeViewerWrites,
          );
        },
      });

      await expectUnreadable();

      const anonymous = await readThread(threadId, null);

      expect(anonymous.body.errors).toBeDefined();
    } finally {
      await destroyInboxThread({ threadId });
    }
  });

  it('lets a participant rename the chat without changing its owner', async () => {
    const owner = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      threadId: randomUUID(),
    };

    await getInboxThreadService().createThread({
      ...owner,
      id: owner.threadId,
      title: 'Original',
    });

    try {
      const refusedRename = await updateThreadRecord(
        owner.threadId,
        { title: 'Rename before taking part' },
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(refusedRename.body.errors[0].extensions.code).toBe('NOT_FOUND');

      const added = await addParticipantsThroughApi({
        threadId: owner.threadId,
        workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      });

      expect(added.body.errors).toBeUndefined();

      const rename = await updateThreadRecord(
        owner.threadId,
        { title: 'Collaborative rename' },
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(rename.body.errors).toBeUndefined();
      expect(
        await getInboxThreadService().getWritableThread(owner),
      ).toMatchObject({
        title: 'Collaborative rename',
        workspaceMemberId: owner.workspaceMemberId,
      });

      const participantView = await readThread(
        owner.threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(participantView.body.errors).toBeUndefined();
      expect(participantView.body.data.recordPermissions[0]).toMatchObject({
        permissions: { canUpdate: true },
      });
    } finally {
      await destroyInboxThread({ threadId: owner.threadId });
    }
  });

  it('stores the member owner and exposes it through the record API', async () => {
    const owner = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      threadId: randomUUID(),
    };
    await getInboxThreadService().createThread({
      ...owner,
      id: owner.threadId,
    });
    try {
      const response = await makeGraphqlApiRequest(
        findOneOperationFactory({
          objectMetadataSingularName: 'inboxThread',
          gqlFields: 'id workspaceMemberId',
          filter: { id: { eq: owner.threadId } },
        }),
      );
      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.inboxThread).toEqual({
        id: owner.threadId,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      });
    } finally {
      await destroyInboxThread({ threadId: owner.threadId });
    }
  });
});

describe('Conversations through the record API', () => {
  const schema = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);
  const readStoredThread = async (threadId: string) => {
    const rows: {
      workspaceMemberId: string | null;
      title: string | null;
      deletedAt: Date | null;
      archivedAt: Date | null;
      activeStreamId: string | null;
    }[] = await global.testDataSource.query(
      `SELECT "workspaceMemberId", title, "deletedAt", "archivedAt", "activeStreamId" FROM ${schema}."inboxThread" WHERE id = $1`,
      [threadId],
    );
    return rows[0] ?? null;
  };
  it('reads a conversation with its relations even though its messages stay out of the API', async () => {
    const threadId = randomUUID();

    await getInboxThreadService().createThread({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      id: threadId,
      title: 'Conversation with hidden messages',
    });

    try {
      const response = await makeGraphqlApiRequest(
        findOneOperationFactory({
          objectMetadataSingularName: 'inboxThread',
          gqlFields:
            'id title messages { edges { node { id } } } turns { edges { node { id } } }',
          filter: { id: { eq: threadId } },
        }),
      );

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.inboxThread).toEqual({
        id: threadId,
        title: 'Conversation with hidden messages',
        messages: { edges: [] },
        turns: { edges: [] },
      });
    } finally {
      await destroyInboxThread({ threadId });
    }
  });

  it('creates, renames, soft deletes, restores and destroys a conversation only for its owner', async () => {
    const created = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        gqlFields: 'id title',
        data: { title: 'Record API conversation' },
      }),
    );
    expect(created.body.errors).toBeUndefined();
    const threadId: string = created.body.data.createInboxThread.id;

    try {
      expect(await readStoredThread(threadId)).toMatchObject({
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        title: 'Record API conversation',
      });

      const ownerView = await makeGraphqlApiRequest(
        findOneOperationFactory({
          objectMetadataSingularName: 'inboxThread',
          gqlFields: 'id title',
          filter: { id: { eq: threadId } },
        }),
      );
      expect(ownerView.body.errors).toBeUndefined();
      expect(ownerView.body.data.inboxThread).toEqual({
        id: threadId,
        title: 'Record API conversation',
      });

      const outsiderList = await makeGraphqlApiRequest(
        findManyOperationFactory({
          objectMetadataSingularName: 'inboxThread',
          objectMetadataPluralName: 'inboxThreads',
          gqlFields: 'id',
          filter: { id: { eq: threadId } },
        }),
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      expect(outsiderList.body.data?.inboxThreads?.edges ?? []).toHaveLength(0);
      const outsiderView = await makeGraphqlApiRequest(
        findOneOperationFactory({
          objectMetadataSingularName: 'inboxThread',
          gqlFields: 'id',
          filter: { id: { eq: threadId } },
        }),
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      expect(outsiderView.body.data?.inboxThread ?? null).toBeNull();
      const outsiderRename = await updateThreadRecord(
        threadId,
        { title: 'Unauthorized rename' },
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      expect(outsiderRename.body.errors).toBeDefined();

      const renamed = await updateThreadRecord(threadId, {
        title: 'Renamed through the record API',
      });
      expect(renamed.body.errors).toBeUndefined();
      expect(renamed.body.data.updateInboxThread.title).toBe(
        'Renamed through the record API',
      );

      const outsiderSoftDelete = await softDeleteThreadRecord(
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      expect(outsiderSoftDelete.body.errors[0].extensions.code).toBe(
        'NOT_FOUND',
      );
      expect((await readStoredThread(threadId))?.deletedAt).toBeNull();

      // Stands in for a running turn, which soft deleting has to stop.
      await global.testDataSource.query(
        `UPDATE ${schema}."inboxThread" SET "activeStreamId" = 'record-api-stream' WHERE id = $1`,
        [threadId],
      );
      const softDeleted = await softDeleteThreadRecord(threadId);
      expect(softDeleted.body.errors).toBeUndefined();
      expect(softDeleted.body.data.deleteInboxThread.deletedAt).not.toBeNull();
      const softDeletedThread = await readStoredThread(threadId);
      expect(softDeletedThread?.deletedAt).not.toBeNull();
      expect(softDeletedThread?.archivedAt).toBeNull();
      expect(softDeletedThread?.activeStreamId).toBeNull();

      const outsiderRestore = await restoreThreadRecord(
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      expect(outsiderRestore.body.errors[0].extensions.code).toBe('NOT_FOUND');
      expect((await readStoredThread(threadId))?.deletedAt).not.toBeNull();

      const restored = await restoreThreadRecord(threadId);
      expect(restored.body.errors).toBeUndefined();
      expect(restored.body.data.restoreInboxThread.deletedAt).toBeNull();
      expect((await readStoredThread(threadId))?.deletedAt).toBeNull();

      const outsiderDestroy = await destroyThreadRecord(
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );
      expect(outsiderDestroy.body.errors).toBeDefined();
      expect(await readStoredThread(threadId)).not.toBeNull();

      const destroyed = await destroyThreadRecord(threadId);
      expect(destroyed.body.errors).toBeUndefined();
      expect(await readStoredThread(threadId)).toBeNull();
    } finally {
      await global.testDataSource.query(
        `DELETE FROM ${schema}."inboxThread" WHERE id = $1`,
        [threadId],
      );
    }
  });

  const waitForDestroyedThread = (threadId: string) => {
    const workspaceEventEmitter =
      getAppProviderByClassName<WorkspaceEventEmitter>('WorkspaceEventEmitter');
    const emitDatabaseBatchEvent =
      workspaceEventEmitter.emitDatabaseBatchEvent.bind(workspaceEventEmitter);

    return new Promise<WorkspaceEventBatch<ObjectRecordDestroyEvent>>(
      (resolve, reject) => {
        const emitSpy = jest
          .spyOn(workspaceEventEmitter, 'emitDatabaseBatchEvent')
          .mockImplementation((databaseBatchEventInput) => {
            emitDatabaseBatchEvent(databaseBatchEventInput);

            if (
              databaseBatchEventInput?.objectMetadataNameSingular !==
                'inboxThread' ||
              databaseBatchEventInput.action !== DatabaseEventAction.DESTROYED
            ) {
              return;
            }

            const events =
              databaseBatchEventInput.events as ObjectRecordDestroyEvent[];

            if (events.some((event) => event.recordId === threadId)) {
              clearTimeout(timeout);
              emitSpy.mockRestore();
              resolve({
                name: computeEventName(
                  'inboxThread',
                  DatabaseEventAction.DESTROYED,
                ),
                workspaceId: databaseBatchEventInput.workspaceId,
                objectMetadata: databaseBatchEventInput.objectMetadata,
                events,
              });
            }
          });
        const timeout = setTimeout(() => {
          emitSpy.mockRestore();
          reject(new Error(`No destroy event for conversation ${threadId}`));
        }, 10_000);
      },
    );
  };

  const isReadableFromDestroyEvent = async ({
    batch,
    threadId,
    userWorkspaceId,
    workspaceMemberId,
  }: {
    batch: WorkspaceEventBatch<ObjectRecordDestroyEvent>;
    threadId: string;
    userWorkspaceId: string;
    workspaceMemberId: string;
  }) => {
    const { userWorkspaceRoleMap } =
      await getAppProviderByClassName<WorkspaceCacheService>(
        'WorkspaceCacheService',
      ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['userWorkspaceRoleMap']);
    if (!isDefined(userWorkspaceRoleMap[userWorkspaceId])) {
      throw new Error(`Seeded role of ${userWorkspaceId} is missing`);
    }

    const readableEvents =
      await getAppProviderByClassName<RecordEventPermissionsReadService>(
        'RecordEventPermissionsReadService',
      ).filterReadableEvents({
        authContext: await resolveWorkspaceMemberAuthContext({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspaceMemberId,
        }),
        eventBatch: batch,
      });

    return readableEvents.some(({ recordId }) => recordId === threadId);
  };

  it.each([false, true])(
    'delivers the destroy of a conversation to its owner only (soft deleted first: %s)',
    async (isSoftDeletedFirst) => {
      const threadId = randomUUID();
      const owner = {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      };
      await getInboxThreadService().createThread({
        ...owner,
        id: threadId,
        title: 'Destroyed conversation audience',
      });

      try {
        if (isSoftDeletedFirst) {
          expect(
            (await softDeleteThreadRecord(threadId)).body.errors,
          ).toBeUndefined();
        }

        const destroyedEvent = waitForDestroyedThread(threadId);
        const destroyed = await destroyThreadRecord(threadId);
        expect(destroyed.body.errors).toBeUndefined();

        const batch = await destroyedEvent;

        expect(await readStoredThread(threadId)).toBeNull();
        expect(
          await isReadableFromDestroyEvent({
            batch,
            threadId,
            userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          }),
        ).toBe(true);
        expect(
          await isReadableFromDestroyEvent({
            batch,
            threadId,
            userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.PHIL,
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
          }),
        ).toBe(false);
      } finally {
        await global.testDataSource.query(
          `DELETE FROM ${schema}."inboxThread" WHERE id = $1`,
          [threadId],
        );
      }
    },
  );
});
