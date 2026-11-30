import { type GraphQLFormattedError } from 'graphql';
import { ErrorCode } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { randomUUID } from 'node:crypto';

import gql from 'graphql-tag';
import { configureChatParticipationModels } from 'test/integration/ai/utils/configure-chat-participation-models.util';
import { createChatParticipationTestContext } from 'test/integration/ai/utils/create-chat-participation-test-context.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { getCoreRepository } from 'test/integration/utils/get-core-repository.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { sendChatParticipationMessage } from 'test/integration/graphql/utils/send-chat-participation-message.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { FileFolder } from 'twenty-shared/types';

import { type CodeInterpreterService } from 'src/engine/core-modules/code-interpreter/code-interpreter.service';
import { FileEntity } from 'src/engine/core-modules/file/entities/file.entity';
import { FILE_STATUS } from 'src/engine/core-modules/file/types/file-status.type';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';
import { type AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { type RecordShareSystemWriteService } from 'src/engine/permissions/record-share/services/record-share-system-write.service';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const OPEN_DIRECT_MESSAGE = gql`
  mutation OpenDirectMessage($workspaceMemberId: UUID!) {
    openDirectMessage(workspaceMemberId: $workspaceMemberId)
  }
`;

const READ_DIRECT_MESSAGE = gql`
  query ReadDirectMessage($threadId: UUID!) {
    chatMessages(threadId: $threadId) {
      parts {
        textContent
      }
    }
  }
`;

const READ_DIRECT_MESSAGE_FILES = gql`
  query ReadDirectMessageFiles($threadId: UUID!) {
    chatMessages(threadId: $threadId) {
      parts {
        type
        fileId
        fileFilename
        fileMediaType
        fileUrl
      }
    }
  }
`;

const READ_DIRECT_MESSAGE_REACTIONS = gql`
  query ReadDirectMessageReactions($threadId: UUID!) {
    chatMessages(threadId: $threadId) {
      id
      reactions {
        emoji
        workspaceMemberIds
      }
    }
  }
`;

const FIND_DIRECT_MESSAGE_UNREAD_COUNTS = gql`
  query FindDirectMessageUnreadCounts {
    agentChatDirectMessageUnreadCounts {
      threadId
      unreadMessageCount
    }
  }
`;

const MARK_READ = gql`
  mutation MarkRead($threadIds: [UUID!]!) {
    updateAgentChatThreadInboxState(threadIds: $threadIds, action: READ) {
      id
    }
  }
`;

const MARK_UNREAD = gql`
  mutation MarkUnread($threadIds: [UUID!]!) {
    updateAgentChatThreadInboxState(threadIds: $threadIds, action: UNREAD) {
      id
    }
  }
`;

const ADD_REACTION = gql`
  mutation AddReaction($messageId: UUID!, $emoji: String!) {
    addAgentChatMessageReaction(messageId: $messageId, emoji: $emoji) {
      emoji
      workspaceMemberIds
    }
  }
`;

describe('Private text direct messages', () => {
  let context: Awaited<ReturnType<typeof createChatParticipationTestContext>>;
  let conversationWriter: AgentConversationWriterService;

  beforeEach(async () => {
    context = await createChatParticipationTestContext();
    conversationWriter =
      getAppProviderByClassName<AgentConversationWriterService>(
        'AgentConversationWriterService',
      );
  });

  const readContentRecords = (
    threadId: string,
  ): Promise<{ id: string; isPrivate: boolean }[]> =>
    global.testDataSource.query(
      `SELECT id, "_isPrivate" AS "isPrivate" FROM "${context.schema}"."agentChatThread" WHERE id = $1
       UNION ALL SELECT id, "_isPrivate" FROM "${context.schema}"."agentTurn" WHERE "threadId" = $1
       UNION ALL SELECT id, "_isPrivate" FROM "${context.schema}"."agentMessage" WHERE "threadId" = $1
       UNION ALL SELECT part.id, part."_isPrivate" FROM "${context.schema}"."agentMessagePart" part
         JOIN "${context.schema}"."agentMessage" message ON message.id = part."messageId" WHERE message."threadId" = $1`,
      [threadId],
    );

  const softDeleteThread = (threadId: string) =>
    global.testDataSource.query(
      `UPDATE "${context.schema}"."agentChatThread" SET "deletedAt" = CURRENT_TIMESTAMP WHERE id = $1`,
      [threadId],
    );

  const readShares = (recordIds: string[]) =>
    global.testDataSource
      .createQueryBuilder()
      .select('"recordId"')
      .addSelect('"principalId"')
      .from(`${context.schema}.recordShare`, 'share')
      .where('"recordId" IN (:...recordIds)', { recordIds })
      .orderBy('"principalId"')
      .getRawMany<{ recordId: string; principalId: string }>();

  const readParts = (messageId: string) =>
    global.testDataSource
      .createQueryBuilder()
      .select(['id', '"messageId"', '"textContent"'])
      .addSelect('"_isPrivate"', 'isPrivate')
      .from(`${context.schema}.agentMessagePart`, 'part')
      .where('"messageId" = :messageId', { messageId })
      .getRawMany<{
        id: string;
        messageId: string;
        textContent: string;
        isPrivate: boolean;
      }>();

  afterEach(async () => {
    await context.cleanup();
  });

  const openDirectMessage = async ({
    workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    token = APPLE_JANE_ADMIN_ACCESS_TOKEN,
  }: {
    workspaceMemberId?: string;
    token?: string;
  } = {}) => {
    const response: {
      body: {
        data: { openDirectMessage: string };
        errors?: readonly GraphQLFormattedError[];
      };
    } = await makeMetadataApiRequest(
      { query: OPEN_DIRECT_MESSAGE, variables: { workspaceMemberId } },
      token,
    );

    expect(response.body.errors).toBeUndefined();

    const threadId = response.body.data.openDirectMessage;

    context.registerThread(threadId);

    return threadId;
  };

  it('reuses one private pair and restores it on reply or reopen without running Ada', async () => {
    const threadId = await openDirectMessage();

    expect(
      await openDirectMessage({
        workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      }),
    ).toBe(threadId);

    const sent = await sendChatParticipationMessage({
      threadId: threadId.toUpperCase(),
      text: 'Hello Jony',
      recipientWorkspaceMemberIds: [
        WORKSPACE_MEMBER_DATA_SEED_IDS.JONY.toUpperCase(),
      ],
    });

    await softDeleteThread(threadId);

    const reply = await sendChatParticipationMessage({
      threadId,
      text: 'Hello Jane',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    for (const response of [sent, reply]) {
      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.sendChatMessage).toMatchObject({
        queued: false,
        streamId: null,
      });
    }

    const history = await makeMetadataApiRequest(
      { query: READ_DIRECT_MESSAGE, variables: { threadId } },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(history.body.errors).toBeUndefined();
    expect(history.body.data.chatMessages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          parts: [expect.objectContaining({ textContent: 'Hello Jony' })],
        }),
        expect.objectContaining({
          parts: [expect.objectContaining({ textContent: 'Hello Jane' })],
        }),
      ]),
    );
    expect(await context.readThread(threadId)).toMatchObject({
      deletedAt: null,
      isAssistantParticipant: false,
      activeStreamId: null,
    });

    const contentRecords = await readContentRecords(threadId);

    expect(contentRecords).toHaveLength(7);

    for (const { id, isPrivate } of contentRecords) {
      expect(isPrivate).toBe(true);

      const shares = await readShares([id]);

      expect(shares.map(({ principalId }) => principalId)).toEqual(
        [
          WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
          WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        ].sort(),
      );
    }

    await softDeleteThread(threadId);

    expect(await openDirectMessage()).toBe(threadId);
    expect(await context.readThread(threadId)).toMatchObject({
      deletedAt: null,
    });
  });

  it('replaces streamed parts and removes their grants when the assistant message is deleted', async () => {
    const threadId = await openDirectMessage();
    const turnId = await conversationWriter.insertTurn({
      workspaceId: context.workspaceId,
      threadId,
      agentId: null,
      status: AgentTurnStatus.COMPLETED,
    });
    const snapshot = {
      workspaceId: context.workspaceId,
      threadId: threadId.toUpperCase(),
      turnId,
      agentId: null,
      id: randomUUID().toUpperCase(),
    };

    await conversationWriter.upsertAssistantMessage({
      ...snapshot,
      parts: [{ type: 'text', text: 'Partial reply' }],
    });
    const originalParts = await readParts(snapshot.id);

    expect(originalParts).toHaveLength(1);
    const originalPartIds = originalParts.map(({ id }) => id);
    expect(await readShares(originalPartIds)).toHaveLength(2);

    await conversationWriter.upsertAssistantMessage({
      ...snapshot,
      parts: [{ type: 'text', text: 'Complete reply' }],
    });
    const replacedParts = await readParts(snapshot.id);

    expect(replacedParts).toEqual([
      expect.objectContaining({
        messageId: snapshot.id.toLowerCase(),
        textContent: 'Complete reply',
        isPrivate: true,
      }),
    ]);
    expect(await readShares(originalPartIds)).toEqual([]);
    const currentRecordIds = [
      snapshot.id,
      ...replacedParts.map(({ id }) => id),
    ];
    expect(await readShares(currentRecordIds)).toHaveLength(4);
    for (const { isPrivate } of await readContentRecords(threadId)) {
      expect(isPrivate).toBe(true);
    }

    await context.chatService.deleteAssistantMessagesForTurn({
      workspaceId: context.workspaceId,
      threadId,
      turnId,
    });

    expect(await readParts(snapshot.id)).toEqual([]);
    expect(await readShares(currentRecordIds)).toEqual([]);
    expect(
      (await readContentRecords(threadId)).map(({ id }) => id).sort(),
    ).toEqual([threadId, turnId].sort());
  });

  it('rolls back a message, its parts and grants when sharing the parts fails', async () => {
    const threadId = await openDirectMessage();
    const turnId = await conversationWriter.insertTurn({
      workspaceId: context.workspaceId,
      threadId,
      agentId: null,
      status: AgentTurnStatus.COMPLETED,
    });
    const recordsBefore = await readContentRecords(threadId);
    const recordShareSystemWriteService =
      getAppProviderByClassName<RecordShareSystemWriteService>(
        'RecordShareSystemWriteService',
      );
    const sharingFailure = new Error('Part sharing failed');
    const insertRecordShares =
      recordShareSystemWriteService.insertRecordShares.bind(
        recordShareSystemWriteService,
      );
    const insertShares = jest
      .spyOn(recordShareSystemWriteService, 'insertRecordShares')
      .mockImplementationOnce(insertRecordShares)
      .mockRejectedValueOnce(sharingFailure);
    const messageId = randomUUID();

    try {
      await expect(
        conversationWriter.insertMessage({
          workspaceId: context.workspaceId,
          threadId,
          turnId,
          id: messageId,
          role: AgentMessageRole.ASSISTANT,
          agentId: null,
          senderWorkspaceMemberId: null,
          parts: [{ type: 'text', text: 'Uncommitted reply' }],
        }),
      ).rejects.toThrow(sharingFailure.message);

      expect(insertShares).toHaveBeenCalledTimes(2);
      expect(await readContentRecords(threadId)).toEqual(recordsBefore);
      expect(await readParts(messageId)).toEqual([]);
      const attemptedRecordIds = insertShares.mock.calls.flatMap(
        ([{ recordShares }]) => recordShares.map(({ recordId }) => recordId),
      );
      expect(await readShares(attemptedRecordIds)).toEqual([]);
    } finally {
      insertShares.mockRestore();
    }
  });

  it('denies an outside administrator access to another pair', async () => {
    const threadId = await openDirectMessage({
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    const sent = await sendChatParticipationMessage({
      threadId,
      text: 'Private pair message',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(sent.body.errors).toBeUndefined();

    const response = await makeMetadataApiRequest({
      query: READ_DIRECT_MESSAGE,
      variables: { threadId },
    });

    expect(response.body.errors?.[0]?.extensions?.code).toBe(
      ErrorCode.NOT_FOUND,
    );
    expect(response.body.data?.chatMessages).toBeFalsy();
  });

  it('lets the pair react to its messages but not an outside administrator', async () => {
    const threadId = await openDirectMessage({
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    const sent = await sendChatParticipationMessage({
      threadId,
      text: 'React to this',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(sent.body.errors).toBeUndefined();

    const history = await makeMetadataApiRequest(
      { query: READ_DIRECT_MESSAGE_REACTIONS, variables: { threadId } },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );
    const [{ id: messageId }] = history.body.data.chatMessages;

    const added = await makeMetadataApiRequest(
      { query: ADD_REACTION, variables: { messageId, emoji: '👍' } },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(added.body.errors).toBeUndefined();
    expect(added.body.data.addAgentChatMessageReaction).toEqual([
      {
        emoji: '👍',
        workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      },
    ]);

    const refused = await makeMetadataApiRequest({
      query: ADD_REACTION,
      variables: { messageId, emoji: '👀' },
    });

    expect(refused.body.errors?.[0]?.extensions?.code).toBe(
      ErrorCode.NOT_FOUND,
    );

    const reread = await makeMetadataApiRequest(
      { query: READ_DIRECT_MESSAGE_REACTIONS, variables: { threadId } },
      APPLE_JONY_MEMBER_ACCESS_TOKEN,
    );

    expect(reread.body.data.chatMessages[0].reactions).toEqual(
      added.body.data.addAgentChatMessageReaction,
    );
  });

  it('shares an attached file with the pair only', async () => {
    const threadId = await openDirectMessage();
    const fileId = randomUUID();
    const filename = 'private.txt';
    const messageId = randomUUID();
    const fileRepository = getCoreRepository<FileEntity>(FileEntity);

    await fileRepository.insert({
      id: fileId,
      workspaceId: context.workspaceId,
      path: `${FileFolder.AgentChat}/${fileId}/${filename}`,
      size: 0,
      mimeType: 'text/plain',
      status: FILE_STATUS.UPLOADED,
    });

    try {
      const sent = await sendChatParticipationMessage({
        threadId,
        messageId,
        text: 'See attached',
        attachments: [{ id: fileId, filename }],
      });

      expect(sent.body.errors).toBeUndefined();

      const peerHistory = await makeMetadataApiRequest(
        { query: READ_DIRECT_MESSAGE_FILES, variables: { threadId } },
        APPLE_JONY_MEMBER_ACCESS_TOKEN,
      );

      expect(peerHistory.body.errors).toBeUndefined();
      expect(peerHistory.body.data.chatMessages).toEqual([
        {
          parts: [
            expect.objectContaining({ type: 'text' }),
            expect.objectContaining({
              type: 'file',
              fileId,
              fileFilename: filename,
              fileMediaType: 'text/plain',
              fileUrl: expect.any(String),
            }),
          ],
        },
      ]);

      const parts = await readParts(messageId);

      expect(parts).toHaveLength(2);
      for (const { id, isPrivate } of parts) {
        expect(isPrivate).toBe(true);
        expect(
          (await readShares([id])).map(({ principalId }) => principalId),
        ).toEqual(
          [
            WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
            WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          ].sort(),
        );
      }
    } finally {
      await fileRepository.delete({ id: fileId });
    }
  });

  it('shows Ada an attachment she cannot read as a placeholder, without file tool instructions', async () => {
    const models = configureChatParticipationModels();
    const isCodeInterpreterEnabled = jest
      .spyOn(
        getAppProviderByClassName<CodeInterpreterService>(
          'CodeInterpreterService',
        ),
        'isEnabled',
      )
      .mockReturnValue(true);
    const threadId = await openDirectMessage();
    const fileId = randomUUID();
    const filename = 'pipeline.csv';
    const fileRepository = getCoreRepository<FileEntity>(FileEntity);

    await fileRepository.insert({
      id: fileId,
      workspaceId: context.workspaceId,
      path: `${FileFolder.AgentChat}/${fileId}/${filename}`,
      size: 0,
      mimeType: 'text/csv',
      status: FILE_STATUS.UPLOADED,
    });

    try {
      const sent = await sendChatParticipationMessage({
        threadId,
        text: 'Can you summarize this?',
        isAssistantMentioned: true,
        attachments: [{ id: fileId, filename }],
      });

      expect(sent.body.errors).toBeUndefined();
      expect(sent.body.data.sendChatMessage.streamId).toEqual(
        expect.any(String),
      );

      await waitForAllJobsToFinish();

      const prompts = models.languageModelCalls.map(({ prompt }) =>
        JSON.stringify(prompt),
      );

      expect(
        prompts.some((prompt) =>
          prompt.includes(`${filename} (type: text/csv)`),
        ),
      ).toBe(true);
      for (const prompt of prompts) {
        expect(prompt).not.toContain(
          'Use the code_interpreter tool to analyze these files',
        );
        expect(prompt).not.toContain(
          'The user has uploaded the following files',
        );
      }
    } finally {
      isCodeInterpreterEnabled.mockRestore();
      models.restore();
      await fileRepository.delete({ id: fileId });
    }
  });

  it('counts the messages the peer wrote since the member last read the pair', async () => {
    const threadId = await openDirectMessage();
    const findUnreadMessageCount = async (token: string) => {
      const response = await makeMetadataApiRequest(
        { query: FIND_DIRECT_MESSAGE_UNREAD_COUNTS },
        token,
      );

      expect(response.body.errors).toBeUndefined();

      const unreadCounts: { threadId: string; unreadMessageCount: number }[] =
        response.body.data.agentChatDirectMessageUnreadCounts;

      return unreadCounts.find(
        (unreadCount) => unreadCount.threadId === threadId,
      )?.unreadMessageCount;
    };

    for (const text of ['First', 'Second']) {
      const response = await sendChatParticipationMessage({ threadId, text });

      expect(response.body.errors).toBeUndefined();
    }

    expect(await findUnreadMessageCount(APPLE_JONY_MEMBER_ACCESS_TOKEN)).toBe(
      2,
    );
    expect(
      await findUnreadMessageCount(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    ).toBeUndefined();

    await sendChatParticipationMessage({
      threadId,
      text: 'Reply',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(
      await findUnreadMessageCount(APPLE_JONY_MEMBER_ACCESS_TOKEN),
    ).toBeUndefined();
    expect(await findUnreadMessageCount(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toBe(1);

    await makeMetadataApiRequest(
      { query: MARK_READ, variables: { threadIds: [threadId] } },
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
    );

    expect(
      await findUnreadMessageCount(APPLE_JANE_ADMIN_ACCESS_TOKEN),
    ).toBeUndefined();

    await sendChatParticipationMessage({
      threadId,
      text: 'After the read',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });

    expect(await findUnreadMessageCount(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toBe(1);

    // Marked unread, the pair counts from the member's last own message, not from the start
    await sendChatParticipationMessage({ threadId, text: 'Third' });
    await sendChatParticipationMessage({
      threadId,
      text: 'Latest',
      token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
    });
    await makeMetadataApiRequest(
      { query: MARK_UNREAD, variables: { threadIds: [threadId] } },
      APPLE_JANE_ADMIN_ACCESS_TOKEN,
    );

    expect(await findUnreadMessageCount(APPLE_JANE_ADMIN_ACCESS_TOKEN)).toBe(1);
  });

  it('rejects a channel before creating a message', async () => {
    const threadId = await openDirectMessage();
    const response = await sendChatParticipationMessage({
      threadId,
      channelId: randomUUID(),
    });

    expect(response.body.errors?.[0]?.extensions).toMatchObject({
      code: ErrorCode.BAD_USER_INPUT,
      subCode: AiExceptionCode.INVALID_AGENT_INPUT,
    });
    expect(await readContentRecords(threadId)).toHaveLength(1);
  });
});
