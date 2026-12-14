import { createChatParticipationTestContext } from 'test/integration/ai/utils/create-chat-participation-test-context.util';
import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { getWorkspaceCustomFlatApplication } from 'test/integration/logic-function-lambda/utils/get-workspace-custom-flat-application.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isPlainObject } from 'twenty-shared/utils';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const isThreadRecordEvent = ({
  recordEvent: { recordId, properties },
  threadId,
}: {
  recordEvent: { recordId: string; properties: object };
  threadId: string;
}) => {
  if (recordId === threadId) {
    return true;
  }

  return (
    'after' in properties &&
    isPlainObject(properties.after) &&
    properties.after.threadId === threadId
  );
};

describe('Record API chat creation initializes personal inbox state', () => {
  let context: Awaited<ReturnType<typeof createChatParticipationTestContext>>;

  beforeEach(async () => {
    context = await createChatParticipationTestContext();
  });

  afterEach(async () => {
    await context.cleanup();
    jest.restoreAllMocks();
  });

  const observeCreationEvents = () => {
    const emit = jest.spyOn(
      getAppProviderByClassName<WorkspaceEventEmitter>('WorkspaceEventEmitter'),
      'emitDatabaseBatchEvent',
    );

    return (threadId: string) =>
      emit.mock.calls.flatMap(([batchEvent]) => {
        if (!isDefined(batchEvent)) {
          return [];
        }

        return batchEvent.events
          .filter((recordEvent) =>
            isThreadRecordEvent({ recordEvent, threadId }),
          )
          .map(
            () =>
              `${batchEvent.objectMetadataNameSingular} ${batchEvent.action}`,
          );
      });
  };
  const expectParticipantCreatedBefore = ({
    events,
    threadAction,
  }: {
    events: string[];
    threadAction: DatabaseEventAction;
  }) => {
    const participantCreatedIndex = events.indexOf(
      `inboxThreadParticipant ${DatabaseEventAction.CREATED}`,
    );

    expect(participantCreatedIndex).toBeGreaterThanOrEqual(0);
    expect(participantCreatedIndex).toBeLessThan(
      events.lastIndexOf(`inboxThread ${threadAction}`),
    );
  };

  const insertUnownedThread = async (assigneeId: string | null = null) => {
    const threadId = context.registerThread();

    await global.testDataSource.query(
      `INSERT INTO "${context.schema}"."inboxThread" (id, title, "assigneeId") VALUES ($1, 'Unowned', $2)`,
      [threadId, assigneeId],
    );

    return threadId;
  };

  const expectCreatorInboxState = async (threadId: string) => {
    const thread = await context.readThread(threadId);
    const participants = await context.readParticipants(threadId);

    expect(thread.workspaceMemberId).toBe(context.workspaceMemberId);
    expect(thread.assigneeId).toBe(context.workspaceMemberId);
    expect(thread.lastActivityAt).toEqual(expect.anything());
    expect(participants).toEqual([
      expect.objectContaining({
        workspaceMemberId: context.workspaceMemberId,
        lastReadAt: thread.lastActivityAt,
        archivedAt: null,
        isSubscribed: true,
      }),
    ]);
  };

  it('creates a read personal inbox copy with the same activity boundary', async () => {
    const readCreationEvents = observeCreationEvents();
    const response = await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        gqlFields: 'id',
        data: { title: 'Created through the record API' },
      }),
    );

    expect(response.body.errors).toBeUndefined();
    const threadId = context.registerThread(
      response.body.data.createInboxThread.id,
    );

    await expectCreatorInboxState(threadId);
    expectParticipantCreatedBefore({
      events: readCreationEvents(threadId),
      threadAction: DatabaseEventAction.UPDATED,
    });
  });

  it('initializes each conversation returned by createMany', async () => {
    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'inboxThread',
        objectMetadataPluralName: 'inboxThreads',
        gqlFields: 'id',
        data: [
          { title: 'Created in a batch' },
          { title: 'Created in a batch' },
        ],
      }),
    );

    expect(response.body.errors).toBeUndefined();

    const createdThreads: { id: string }[] =
      response.body.data.createInboxThreads;
    const threadIds = createdThreads.map(({ id }) =>
      context.registerThread(id),
    );

    expect(threadIds).toHaveLength(2);

    for (const threadId of threadIds) {
      await expectCreatorInboxState(threadId);
    }
  });

  it('preserves an existing owner when creator initialization is repeated by another member', async () => {
    const threadId = await context.createThread();
    const participantsBefore = await context.readParticipants(threadId);
    const authContext = await context.sharingService.getAuthContextOrThrow({
      workspaceId: context.workspaceId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    await context.threadService.assignCreatedThreadsToCreator({
      authContext,
      threadIds: [threadId],
    });

    expect(await context.readThread(threadId)).toMatchObject({
      workspaceMemberId: context.workspaceMemberId,
      assigneeId: context.workspaceMemberId,
    });
    expect(await context.readParticipants(threadId)).toEqual(
      participantsBefore,
    );
  });

  it('keeps the assignee of an unowned chat the record API gives its creator', async () => {
    const threadId = await insertUnownedThread(
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    );
    const authContext = await context.sharingService.getAuthContextOrThrow({
      workspaceId: context.workspaceId,
      workspaceMemberId: context.workspaceMemberId,
    });

    await context.threadService.assignCreatedThreadsToCreator({
      authContext,
      threadIds: [threadId],
    });

    expect(await context.readThread(threadId)).toMatchObject({
      workspaceMemberId: context.workspaceMemberId,
      assigneeId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });
  });

  it('leaves unassigned an unowned chat with activity that the record API gives its creator', async () => {
    const threadId = context.registerThread();

    await global.testDataSource.query(
      `INSERT INTO "${context.schema}"."inboxThread" (id, title, "lastActivityAt") VALUES ($1, 'Active', now())`,
      [threadId],
    );

    const authContext = await context.sharingService.getAuthContextOrThrow({
      workspaceId: context.workspaceId,
      workspaceMemberId: context.workspaceMemberId,
    });

    await context.threadService.assignCreatedThreadsToCreator({
      authContext,
      threadIds: [threadId],
    });

    expect(await context.readThread(threadId)).toMatchObject({
      workspaceMemberId: context.workspaceMemberId,
      assigneeId: null,
    });
  });

  it('leaves unassigned a chat a workflow or an app creates for its member through the record API', async () => {
    const threadId = await insertUnownedThread();
    const authContext = await context.sharingService.getAuthContextOrThrow({
      workspaceId: context.workspaceId,
      workspaceMemberId: context.workspaceMemberId,
    });

    await context.threadService.assignCreatedThreadsToCreator({
      authContext: {
        ...authContext,
        application: await getWorkspaceCustomFlatApplication(
          context.workspaceId,
        ),
      },
      threadIds: [threadId],
    });

    expect(await context.readThread(threadId)).toMatchObject({
      workspaceMemberId: context.workspaceMemberId,
      assigneeId: null,
    });
    expect(await context.readParticipants(threadId)).toEqual([
      expect.objectContaining({
        workspaceMemberId: context.workspaceMemberId,
        isSubscribed: true,
      }),
    ]);
  });

  it('assigns a chat created already owned by its creator under the chat rule flag', async () => {
    const threadId = context.registerThread();

    await global.testDataSource.query(
      `INSERT INTO "${context.schema}"."inboxThread" (id, title, "workspaceMemberId") VALUES ($1, 'Owned', $2)`,
      [threadId, context.workspaceMemberId],
    );

    const authContext = await context.sharingService.getAuthContextOrThrow({
      workspaceId: context.workspaceId,
      workspaceMemberId: context.workspaceMemberId,
    });
    const wasRuleAccessEnabled =
      await context.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
        context.workspaceId,
      );

    await context.featureFlagService.upsertWorkspaceFeatureFlag({
      workspaceId: context.workspaceId,
      featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
      value: true,
    });

    try {
      await context.threadService.assignCreatedThreadsToCreator({
        authContext,
        threadIds: [threadId],
      });
    } finally {
      await context.featureFlagService.upsertWorkspaceFeatureFlag({
        workspaceId: context.workspaceId,
        featureFlag: FeatureFlagKey.IS_AGENT_CHAT_RULE_ACCESS_ENABLED,
        value: wasRuleAccessEnabled,
      });
    }

    expect(await context.readThread(threadId)).toMatchObject({
      workspaceMemberId: context.workspaceMemberId,
      assigneeId: context.workspaceMemberId,
      lastActivityAt: expect.anything(),
    });
  });

  it('assigns a new channel chat to its creator', async () => {
    const threadId = await context.createChannelThread();

    expect(await context.readThread(threadId)).toMatchObject({
      channelId: expect.any(String),
      workspaceMemberId: context.workspaceMemberId,
      assigneeId: context.workspaceMemberId,
    });
  });

  it('leaves a chat a run opens or continues for a member unassigned, as they do not follow it', async () => {
    const openedThreadId = context.registerThread();
    const unownedThreadId = await insertUnownedThread();

    for (const threadId of [openedThreadId, unownedThreadId]) {
      await context.threadService.claimThreadForRun({
        workspaceId: context.workspaceId,
        workspaceMemberId: context.workspaceMemberId,
        threadId,
        title: 'Run',
      });

      expect(await context.readThread(threadId)).toMatchObject({
        workspaceMemberId: context.workspaceMemberId,
        assigneeId: null,
      });
    }
  });

  it('initializes the same creator inbox state through createChatThread', async () => {
    const readCreationEvents = observeCreationEvents();
    const threadId = await context.createThread();

    await expectCreatorInboxState(threadId);
    expectParticipantCreatedBefore({
      events: readCreationEvents(threadId),
      threadAction: DatabaseEventAction.CREATED,
    });
  });
});
