import { updateFeatureFlag } from 'test/integration/metadata/suites/utils/update-feature-flag.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { deleteOneOperationFactory } from 'test/integration/graphql/utils/delete-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { findOneOperationFactory } from 'test/integration/graphql/utils/find-one-operation-factory.util';
import { restoreOneOperationFactory } from 'test/integration/graphql/utils/restore-one-operation-factory.util';
import { updateOneOperationFactory } from 'test/integration/graphql/utils/update-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { setManualRecordShare } from 'test/integration/utils/set-manual-record-share.util';
import { destroyAgentChatThread } from 'test/integration/utils/destroy-agent-chat-thread.util';
import { randomUUID } from 'node:crypto';
import { type ObjectRecordDestroyEvent } from 'twenty-shared/database-events';
import {
  FeatureFlagKey,
  RecordShareAccessLevel,
  RecordSharePrincipalType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { type AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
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

const getAgentChatThreadService = () =>
  getAppProviderByClassName<AgentChatThreadService>('AgentChatThreadService');

// Avoids loading the migration runner's ESM dependencies in Jest; the command gets the real service from the test app.
jest.mock(
  'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service',
  () => ({ WorkspaceMigrationValidateBuildAndRunService: class {} }),
);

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
const setRecordSharingEnabled = (value: boolean) =>
  updateFeatureFlag({
    featureFlag: FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
    value,
    expectToFail: false,
  });

beforeAll(() => setRecordSharingEnabled(true));

afterAll(() => setRecordSharingEnabled(false));

describe('Conversation ownership through the authenticated API', () => {
  it('stores the member owner and exposes it through the record API', async () => {
    const owner = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      threadId: randomUUID(),
    };
    await getAgentChatThreadService().createThread({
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
      await destroyAgentChatThread({ threadId: owner.threadId });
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
  const readShares = (threadId: string) =>
    global.testDataSource.query(
      `SELECT "principalId", "principalType", "accessLevel", "rowCause" FROM ${schema}."recordShare" WHERE "recordId" = $1`,
      [threadId],
    );
  it('reads a conversation with its relations even though its messages stay out of the API', async () => {
    const threadId = randomUUID();

    await getAgentChatThreadService().createThread({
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
      await destroyAgentChatThread({ threadId });
    }
  });

  it('creates, renames, soft deletes, restores and destroys a conversation only for its owner', async () => {
    const created = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        gqlFields: 'id title',
        data: {
          title: 'Record API conversation',
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        },
      }),
    );
    expect(created.body.errors).toBeUndefined();
    const threadId: string = created.body.data.createInboxThread.id;

    try {
      expect(await readStoredThread(threadId)).toMatchObject({
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        title: 'Record API conversation',
      });
      expect(await readShares(threadId)).toEqual([]);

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
      await global.testDataSource.query(
        `DELETE FROM ${schema}."recordShare" WHERE "recordId" = $1`,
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
    'delivers the destroy of a conversation to its owner and grantees only (soft deleted first: %s)',
    async (isSoftDeletedFirst) => {
      const threadId = randomUUID();
      const owner = {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      };
      const { flatObjectMetadataMaps } =
        await getAppProviderByClassName<WorkspaceCacheService>(
          'WorkspaceCacheService',
        ).getOrRecompute(SEED_APPLE_WORKSPACE_ID, ['flatObjectMetadataMaps']);

      await getAgentChatThreadService().createThread({
        ...owner,
        id: threadId,
        title: 'Destroyed conversation audience',
      });

      try {
        await setManualRecordShare({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          enabled: true,
          share: {
            objectMetadataId:
              flatObjectMetadataMaps.byUniversalIdentifier[
                STANDARD_OBJECTS.agentChatThread.universalIdentifier
              ]!.id,
            recordId: threadId,
            sourceId: threadId,
            principalId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
            principalType: RecordSharePrincipalType.WORKSPACE_MEMBER,
            accessLevel: RecordShareAccessLevel.READ,
          },
        });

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
            userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JONY,
            workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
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
        await global.testDataSource.query(
          `DELETE FROM ${schema}."recordShare" WHERE "recordId" = $1`,
          [threadId],
        );
      }
    },
  );
});
