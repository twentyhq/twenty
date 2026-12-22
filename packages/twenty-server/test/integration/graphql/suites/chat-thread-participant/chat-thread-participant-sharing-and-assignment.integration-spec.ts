import { addMinutes } from 'date-fns';
import { EventEmitter, once } from 'node:events';
import { isDefined } from 'twenty-shared/utils';
import { waitForBlockedDatabaseQueryOrThrow } from 'test/integration/ai/utils/wait-for-blocked-database-query-or-throw.util';
import {
  deleteThreadsJaneCannotDestroy,
  openDirectMessageWithJony,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/inbox-attention-test.util';
import { ASSIGN_INBOX_THREADS_BY_FILTER } from 'test/integration/graphql/suites/chat-thread-participant/utils/assign-inbox-threads-by-filter-mutation.constant';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { resolveWorkspaceMemberAuthContext } from 'test/integration/utils/resolve-workspace-member-auth-context.util';
import { InboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-delivery-reason.enum';
import { type InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { type InboxThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant.service';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { getAgentHistoryRepositoryToken } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';
import {
  setUpChatThreadParticipantTests,
  SCHEMA,
  buildFutureSnoozedUntil,
  assign,
  readAssigneeId,
  addParticipants,
  runInboxAction,
  findThreadParticipants,
  findMyParticipant,
  findParticipantEvents,
  spyOnParticipantEvents,
  readThreadActivity,
  runWithJonyReadingEveryChat,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';

describe('Chat thread participant sharing, subscription and assignment through the authenticated API', () => {
  const { createTestThread } = setUpChatThreadParticipantTests();

  it('brings the thread back and marks it read for the member who writes in it', async () => {
    const threadId = await createTestThread();

    await runWithJonyReadingEveryChat(async () => {
      await runInboxAction('ARCHIVE', threadId, {
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });
      await runInboxAction('ARCHIVE', threadId);
      await runInboxAction('UNREAD', threadId);

      const { lastActivityAt } =
        await getAppProviderByClassName<InboxThreadParticipantService>(
          'InboxThreadParticipantService',
        ).recordMemberActivity({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          threadId,
          text: 'Can you check the Stripe renewal?',
        });

      const owner = await findMyParticipant(threadId);

      expect(lastActivityAt).not.toBeNull();
      expect(await readThreadActivity(threadId)).toMatchObject({
        lastMessageText: 'Can you check the Stripe renewal?',
        lastMessageSenderWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        writerWorkspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
      });
      expect(owner).toMatchObject({ archivedAt: null, snoozedUntil: null });
      expect(new Date(owner!.lastReadAt!).getTime()).toBe(
        lastActivityAt!.getTime(),
      );

      const member = await findMyParticipant(
        threadId,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(new Date(member!.archivedAt!).getTime()).toBeLessThan(
        lastActivityAt!.getTime(),
      );
      expect(member!.lastReadAt).toBeNull();
    });
  });

  it('brings a thread back for its members on activity no member wrote', async () => {
    const threadId = await createTestThread();
    const archived = await runInboxAction('ARCHIVE', threadId);

    expect(archived.body.errors).toBeUndefined();
    expect(
      archived.body.data.updateAgentChatThreadInboxState[0].archivedAt,
    ).not.toBeNull();

    await getAppProviderByClassName<InboxThreadService>(
      'InboxThreadService',
    ).recordThreadActivity({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      threadId,
      text: 'The renewal is due next week.',
    });

    const owner = await findMyParticipant(threadId);
    const { lastActivityAt, ...lastMessage } =
      await readThreadActivity(threadId);

    expect(lastMessage).toMatchObject({
      lastMessageText: 'The renewal is due next week.',
      lastMessageSenderWorkspaceMemberId: null,
    });

    expect(new Date(owner!.archivedAt!).getTime()).toBeLessThan(
      lastActivityAt.getTime(),
    );
    expect(new Date(owner!.lastReadAt!).getTime()).toBeLessThan(
      lastActivityAt.getTime(),
    );
  });

  it("only lists the caller's own rows", async () => {
    const threadId = await createTestThread();

    await addParticipants({
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    });
    await runInboxAction('ARCHIVE', threadId, {
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    const rows: { workspaceMemberId: string }[] =
      await global.testDataSource.query(
        `SELECT "workspaceMemberId" FROM ${SCHEMA}."inboxThreadParticipant" WHERE "threadId" = $1`,
        [threadId],
      );

    expect(rows).toHaveLength(2);
    expect(
      await findThreadParticipants(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toEqual([
      expect.objectContaining({
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      }),
    ]);
  });

  it('shares the thread with a mentioned member and brings it to their inbox unread', async () => {
    const threadId = await createTestThread();

    expect(
      await findMyParticipant(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toBeUndefined();

    expect(
      await addParticipants({
        threadId,
        workspaceMemberIds: [
          WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        ],
      }),
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JONY]);
    expect(
      await findMyParticipant(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toMatchObject({ lastReadAt: null, archivedAt: null, snoozedUntil: null });
    expect(
      (await readThreadActivity(threadId)).writerWorkspaceMemberIds,
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JONY]);

    // Editors can mention others too; the owner keeps following as owner
    expect(
      await addParticipants({
        threadId,
        workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      }),
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JANE]);
    expect(await findMyParticipant(threadId)).toMatchObject({
      lastReadAt: null,
    });
    expect(
      (await readThreadActivity(threadId)).writerWorkspaceMemberIds,
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JONY]);
  });

  it('retains both writers when inbox deliveries update the same thread concurrently', async () => {
    const threadId = await createTestThread();
    const workspaceMemberIds = [
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    ];

    const threadRepository = global.app.get<
      string,
      AgentHistoryRepository<InboxThreadWorkspaceEntity>
    >(getAgentHistoryRepositoryToken('inboxThread'), { strict: false });
    const updateThread = threadRepository.update.bind(threadRepository);
    const updateEvents = new EventEmitter();
    const WRITER_UPDATES_READY = 'writer-updates-ready';
    const concurrentUpdatesReady = once(updateEvents, WRITER_UPDATES_READY);
    let initialUpdateCount = 0;

    jest
      .spyOn(threadRepository, 'update')
      .mockImplementation(async (...args) => {
        const [workspaceId, criteria, values] = args;
        const isTargetWriterUpdate =
          workspaceId === SEED_APPLE_WORKSPACE_ID &&
          criteria.id === threadId &&
          isDefined(values.writerWorkspaceMemberIds);

        if (!isTargetWriterUpdate || initialUpdateCount >= 2) {
          return updateThread(...args);
        }

        initialUpdateCount += 1;

        if (initialUpdateCount === 2) {
          updateEvents.emit(WRITER_UPDATES_READY);
        }

        await concurrentUpdatesReady;

        return updateThread(...args);
      });

    await Promise.all(
      workspaceMemberIds.map((workspaceMemberId) =>
        getAppProviderByClassName<InboxDeliveryService>(
          'InboxDeliveryService',
        ).deliverThreadToMemberInboxes({
          workspaceId: SEED_APPLE_WORKSPACE_ID,
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          threadId,
          workspaceMemberIds: [workspaceMemberId],
          reason: InboxDeliveryReason.RECIPIENT,
        }),
      ),
    );

    expect(
      (await readThreadActivity(threadId)).writerWorkspaceMemberIds?.sort(),
    ).toEqual([...workspaceMemberIds].sort());
  });

  it('brings the thread back unread for a participant who had read and archived it', async () => {
    const threadId = await createTestThread();

    await addParticipants({
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    });
    await runInboxAction('READ', threadId, {
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    await runInboxAction('ARCHIVE', threadId, {
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    await addParticipants({
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    });

    expect(
      await findMyParticipant(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toMatchObject({ lastReadAt: null, archivedAt: null, snoozedUntil: null });
    expect(
      (await readThreadActivity(threadId)).writerWorkspaceMemberIds,
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JONY]);
  });

  it('refuses a member who can only read the thread', async () => {
    const threadId = await createTestThread();

    await runWithJonyReadingEveryChat(async () => {
      await expect(
        addParticipants({
          threadId,
          workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.TIM],
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        }),
      ).rejects.toMatchObject({ code: AiExceptionCode.THREAD_NOT_FOUND });
      expect(
        (await readThreadActivity(threadId)).writerWorkspaceMemberIds ?? [],
      ).toEqual([]);
    });
  });

  it('keeps an unsubscribed chat done through new activity', async () => {
    const threadId = await createTestThread();

    await assign(threadId, null);

    const unsubscribed = await runInboxAction('UNSUBSCRIBE', threadId);

    expect(unsubscribed.body.errors).toBeUndefined();
    expect(
      unsubscribed.body.data.updateAgentChatThreadInboxState[0],
    ).toMatchObject({ isSubscribed: false, snoozedUntil: null });
    expect(
      unsubscribed.body.data.updateAgentChatThreadInboxState[0].archivedAt,
    ).not.toBeNull();

    await getAppProviderByClassName<InboxThreadService>(
      'InboxThreadService',
    ).recordThreadActivity({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      threadId,
      text: 'The renewal went through',
    });

    expect(await findMyParticipant(threadId)).toMatchObject({
      isSubscribed: false,
    });

    // Subscribing again leaves the chat where it is until something happens
    const subscribed = await runInboxAction('SUBSCRIBE', threadId);

    expect(subscribed.body.errors).toBeUndefined();
    expect(
      subscribed.body.data.updateAgentChatThreadInboxState[0],
    ).toMatchObject({
      isSubscribed: true,
      archivedAt:
        unsubscribed.body.data.updateAgentChatThreadInboxState[0].archivedAt,
    });
  });

  it('follows the chat again for a member who reopens, snoozes or writes in it', async () => {
    const threadId = await createTestThread();

    await assign(threadId, null);

    await runInboxAction('UNSUBSCRIBE', threadId);
    await runInboxAction('MOVE_TO_INBOX', threadId);

    expect(await findMyParticipant(threadId)).toMatchObject({
      isSubscribed: true,
      archivedAt: null,
    });

    await runInboxAction('UNSUBSCRIBE', threadId);
    await runInboxAction('SNOOZE', threadId, {
      snoozedUntil: buildFutureSnoozedUntil(),
    });

    expect(await findMyParticipant(threadId)).toMatchObject({
      isSubscribed: true,
    });

    await runInboxAction('UNSUBSCRIBE', threadId);
    await getAppProviderByClassName<InboxThreadParticipantService>(
      'InboxThreadParticipantService',
    ).recordMemberActivity({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      threadId,
      text: 'Back on this one',
    });

    expect(await findMyParticipant(threadId)).toMatchObject({
      isSubscribed: true,
      archivedAt: null,
    });
  });

  it('follows the chat again and records the mention for a mentioned member who had unsubscribed', async () => {
    const threadId = await createTestThread();

    await addParticipants({
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    });

    const firstMention = await findMyParticipant(
      threadId,
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(firstMention).toMatchObject({ isSubscribed: true });
    expect(firstMention!.lastMentionedAt).not.toBeNull();

    await runInboxAction('UNSUBSCRIBE', threadId, {
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    await addParticipants({
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    });

    const secondMention = await findMyParticipant(
      threadId,
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(secondMention).toMatchObject({
      isSubscribed: true,
      archivedAt: null,
      lastReadAt: null,
    });
    expect(new Date(secondMention!.lastMentionedAt!).getTime()).toBeGreaterThan(
      new Date(firstMention!.lastMentionedAt!).getTime(),
    );
  });

  it('assigns a chat to a member who could not read it, who then finds it unread in their inbox', async () => {
    const threadId = await createTestThread();
    const response = await assign(
      threadId,
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    );

    expect(response.body.errors).toBeUndefined();
    expect(await readAssigneeId(threadId)).toBe(
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    );
    expect(
      await findMyParticipant(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toMatchObject({
      isSubscribed: true,
      archivedAt: null,
      lastReadAt: null,
    });
    expect(
      (await readThreadActivity(threadId)).writerWorkspaceMemberIds,
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JONY]);
  });

  it('preserves chats already assigned to the selected member without counting them as skipped', async () => {
    const alreadyAssignedId = await createTestThread();
    const otherThreadId = await createTestThread();
    const assigneeWorkspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JONY;
    const token = APPLE_JONY_MEMBER_ACCESS_TOKEN;

    await assign(alreadyAssignedId, assigneeWorkspaceMemberId);
    await runInboxAction('READ', alreadyAssignedId, { token });
    await runInboxAction('ARCHIVE', alreadyAssignedId, { token });

    const before = await findMyParticipant(alreadyAssignedId, token);

    expect(before).toMatchObject({
      lastReadAt: expect.anything(),
      archivedAt: expect.anything(),
    });

    const skippedCount = await getAppProviderByClassName<InboxThreadService>(
      'InboxThreadService',
    ).assignBatch({
      authContext: await resolveWorkspaceMemberAuthContext({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      }),
      threadIds: [alreadyAssignedId, otherThreadId],
      assigneeWorkspaceMemberId,
    });

    expect(skippedCount).toBe(0);
    expect(await readAssigneeId(otherThreadId)).toBe(assigneeWorkspaceMemberId);
    expect(await findMyParticipant(alreadyAssignedId, token)).toEqual(before);
  });

  it('keeps both writers when two members are assigned the same chat concurrently', async () => {
    const threadId = await createTestThread();
    const assigneeIds = [
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
    ];

    const responses = await Promise.all(
      assigneeIds.map((assigneeId) => assign(threadId, assigneeId)),
    );

    for (const response of responses) {
      expect(response.body.errors).toBeUndefined();
    }

    expect(
      (await readThreadActivity(threadId)).writerWorkspaceMemberIds?.sort(),
    ).toEqual([...assigneeIds].sort());
  });

  it('uses the latest participant state when an archive commits during assignment', async () => {
    const threadId = await createTestThread();
    const workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE;
    const eventSpy = spyOnParticipantEvents();
    const archiveUpdatedAt = addMinutes(new Date(), 1);

    const { pendingAssignment } = await global.testDataSource.transaction(
      async (manager) => {
        const [{ processId }] = await manager.query<{ processId: number }[]>(
          `SELECT pg_backend_pid() AS "processId"
           FROM ${SCHEMA}."inboxThreadParticipant"
           WHERE "threadId" = $1 AND "workspaceMemberId" = $2 FOR UPDATE`,
          [threadId, workspaceMemberId],
        );
        const pendingAssignment = Promise.resolve(
          assign(threadId, workspaceMemberId),
        );

        await waitForBlockedDatabaseQueryOrThrow(processId);

        await manager.query(
          `UPDATE ${SCHEMA}."inboxThreadParticipant"
           SET "archivedAt" = now(), "updatedAt" = $3
           WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
          [threadId, workspaceMemberId, archiveUpdatedAt],
        );

        return { pendingAssignment };
      },
    );

    const response = await pendingAssignment;

    expect(response.body.errors).toBeUndefined();

    const participant = await findMyParticipant(threadId);

    expect(participant!.archivedAt).toBeNull();
    expect(findParticipantEvents(eventSpy, threadId)).toEqual([
      { action: 'updated', updatedFields: ['archivedAt', 'updatedAt'] },
    ]);
    expect(new Date(participant!.updatedAt).getTime()).toBeGreaterThan(
      archiveUpdatedAt.getTime(),
    );
  });

  it('keeps a chat read for a member who assigns it to themselves', async () => {
    const threadId = await createTestThread();

    await runInboxAction('ARCHIVE', threadId);

    const response = await assign(
      threadId,
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    );

    expect(response.body.errors).toBeUndefined();

    const participant = await findMyParticipant(threadId);

    expect(participant).toMatchObject({ archivedAt: null, isSubscribed: true });
    expect(participant!.lastReadAt).not.toBeNull();
    expect(
      (await readThreadActivity(threadId)).writerWorkspaceMemberIds ?? [],
    ).toEqual([]);
  });

  it('keeps the former assignee following the chat once it is unassigned', async () => {
    const threadId = await createTestThread();

    await assign(threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JONY);

    const response = await assign(threadId, null);

    expect(response.body.errors).toBeUndefined();
    expect(await readAssigneeId(threadId)).toBeNull();
    expect(
      await findMyParticipant(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toMatchObject({ isSubscribed: true });
  });

  it('skips direct messages for both subscription actions', async () => {
    const threadId = await openDirectMessageWithJony();

    try {
      for (const action of ['UNSUBSCRIBE', 'SUBSCRIBE']) {
        const response = await runInboxAction(action, threadId);

        expect(response.body.errors).toBeUndefined();
        expect(response.body.data.updateAgentChatThreadInboxState).toEqual([]);
      }
    } finally {
      await deleteThreadsJaneCannotDestroy([threadId]);
    }
  });

  it('returns no changes when the assignee tries to unsubscribe', async () => {
    const threadId = await createTestThread();

    await assign(threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.JONY);

    const response = await runInboxAction('UNSUBSCRIBE', threadId, {
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.updateAgentChatThreadInboxState).toEqual([]);
    expect(
      await findMyParticipant(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toMatchObject({ isSubscribed: true });
  });

  it('skips a chat assigned to the caller while a batch unsubscribe waits for its lock', async () => {
    const assignedThreadId = await createTestThread();
    const unassignedThreadId = await createTestThread();

    await assign(assignedThreadId, null);
    await assign(unassignedThreadId, null);

    const { pendingUnsubscribe } = await global.testDataSource.transaction(
      async (manager) => {
        const [{ processId }] = await manager.query<{ processId: number }[]>(
          `WITH assignment AS (
             UPDATE ${SCHEMA}."inboxThread" SET "assigneeId" = $1 WHERE id = $2
             RETURNING id
           )
           SELECT pg_backend_pid() AS "processId" FROM assignment`,
          [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE, assignedThreadId],
        );
        const pendingUnsubscribe = Promise.resolve(
          runInboxAction('UNSUBSCRIBE', [assignedThreadId, unassignedThreadId]),
        );

        await waitForBlockedDatabaseQueryOrThrow(processId);

        return { pendingUnsubscribe };
      },
    );

    const response = await pendingUnsubscribe;

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.updateAgentChatThreadInboxState).toEqual([
      expect.objectContaining({
        threadId: unassignedThreadId,
        isSubscribed: false,
      }),
    ]);
    expect(await findMyParticipant(assignedThreadId)).toMatchObject({
      isSubscribed: true,
    });
  });

  it.each([{ and: [{ or: [] }, {}] }, { id: {} }])(
    'rejects an empty or malformed inbox thread filter %j',
    async (filter) => {
      const response = await makeMetadataApiRequest({
        query: ASSIGN_INBOX_THREADS_BY_FILTER,
        variables: { assigneeWorkspaceMemberId: null, filter },
      });

      expect(response.body.errors[0].extensions.code).toBe('BAD_USER_INPUT');
    },
  );

  it('refuses a filtered assignment that leaves the assignee out, and keeps the assignee', async () => {
    const threadId = await createTestThread();

    const response = await makeMetadataApiRequest({
      query: ASSIGN_INBOX_THREADS_BY_FILTER,
      variables: { filter: { id: { in: [threadId] } } },
    });

    expect(response.body.errors[0].extensions.subCode).toBe(
      AiExceptionCode.INVALID_CHAT_THREAD_ASSIGNEE,
    );
    expect(await readAssigneeId(threadId)).toBe(
      WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    );
  });

  it('assigns the full batch and subscribes both existing and new participants', async () => {
    const sharedId = await createTestThread();
    const privateId = await createTestThread();
    const assigneeWorkspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JONY;

    await addParticipants({
      threadId: sharedId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    });
    await runInboxAction('ARCHIVE', sharedId, {
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    const response = await makeMetadataApiRequest({
      query: ASSIGN_INBOX_THREADS_BY_FILTER,
      variables: {
        filter: { id: { in: [sharedId, privateId] } },
        assigneeWorkspaceMemberId,
      },
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.result).toEqual({
      skippedCount: 0,
      isContinuingInBackground: false,
    });
    for (const threadId of [sharedId, privateId]) {
      expect(await readAssigneeId(threadId)).toBe(assigneeWorkspaceMemberId);
      expect(
        await findMyParticipant(threadId, APPLE_JONY_MEMBER_ACCESS_TOKEN),
      ).toMatchObject({
        isSubscribed: true,
        archivedAt: null,
        lastReadAt: null,
      });
    }
  });

  it('reports a read-only thread and continues assigning writable matches', async () => {
    const [readOnlyId, writableId] = [
      await createTestThread(),
      await createTestThread(),
    ].sort();

    await addParticipants({
      threadId: writableId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
    });

    await runWithJonyReadingEveryChat(async () => {
      const response = await makeMetadataApiRequest(
        {
          query: ASSIGN_INBOX_THREADS_BY_FILTER,
          variables: {
            assigneeWorkspaceMemberId: null,
            filter: { id: { in: [readOnlyId, writableId] } },
          },
        },
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.result.skippedCount).toBe(1);
      expect(await readAssigneeId(readOnlyId)).toBe(
        WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      );
      expect(await readAssigneeId(writableId)).toBeNull();
    });
  });

  it('refuses to assign a chat for a member who can only read it', async () => {
    const threadId = await createTestThread();

    await runWithJonyReadingEveryChat(async () => {
      const response = await assign(
        threadId,
        WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(response.body.errors[0].extensions.code).toBe('NOT_FOUND');
      expect(await readAssigneeId(threadId)).toBe(
        WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      );
    });
  });
});
