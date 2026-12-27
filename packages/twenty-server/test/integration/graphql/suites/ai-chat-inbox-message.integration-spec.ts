import { formatRecordReference } from 'twenty-shared/ai';
import { parse } from 'graphql';
import {
  findMyParticipant,
  findParticipantEvents,
  runInboxAction,
  spyOnParticipantEvents,
} from 'test/integration/graphql/suites/chat-thread-participant/utils/chat-thread-participant-test.util';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import { createOneOperationFactory } from 'test/integration/graphql/utils/create-one-operation-factory.util';
import { destroyOneOperationFactory } from 'test/integration/graphql/utils/destroy-one-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { cleanupApplicationAndAppRegistration } from 'test/integration/metadata/suites/application/utils/cleanup-application-and-app-registration.util';
import {
  type ApplicationWithResources,
  setupApplicationWithResources,
} from 'test/integration/metadata/suites/application/utils/setup-application-with-resources.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyInboxThread } from 'test/integration/utils/destroy-inbox-thread.util';
import { generateApplicationTokenPair } from 'test/integration/utils/generate-application-token-pair.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { v4 as uuidv4 } from 'uuid';

import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { type InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { buildInboxMessageIds } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-message-ids.util';
import { buildInboxMessageToolCallId } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-message-tool-call-id.util';
import { buildInboxThreadId } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-thread-id.util';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { OPPORTUNITY_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/opportunity-data-seeds.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const schema = getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID);

const SEND_INBOX_MESSAGE = parse(`
  mutation SendInboxMessage($input: SendInboxMessageInput!) {
    sendInboxMessage(input: $input) {
      threadId
    }
  }
`);

const QUESTION = {
  header: 'Share',
  question: 'Do you want to share it with the other attendees?',
  options: [{ label: 'Draft a recap email' }, { label: 'Not now' }],
};

const proposeEmail = (subject: string) => ({
  toolName: 'propose_tool_call',
  input: {
    toolName: 'send_email',
    arguments: {
      recipients: { to: 'team@acme.com', cc: '', bcc: '' },
      subject,
      body: { type: 'text', text: 'Thanks for your time today.' },
    },
    summary: subject,
  },
});

// The model is not called here: the resumed stream is only checked for being
// queued.
describe('Sending an inbox message as an application', () => {
  const input = {
    workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
    threadKey: `inbox-thread-${uuidv4()}`,
    idempotencyKey: 'first-recording',
    title: 'Your first call recording is ready',
    text: 'Your first call was recorded: **Weekly sync**.',
    toolCall: { toolName: 'ask_question', input: QUESTION },
  };
  let application: ApplicationWithResources;
  let applicationToken: string;
  let threadId: string;
  let continueRun: jest.SpyInstance;
  const spies: jest.SpyInstance[] = [];

  const sendInboxMessage = (
    token: string,
    overrides: Record<string, unknown> = {},
  ) =>
    makeMetadataApiRequest(
      {
        query: SEND_INBOX_MESSAGE,
        variables: { input: { ...input, ...overrides } },
      },
      token,
    );

  const readPendingQuestionMessageId = async (id = threadId) =>
    (
      await global.testDataSource.query(
        `SELECT "pendingQuestionMessageId" FROM "${schema}"."inboxThread" WHERE id = $1`,
        [id],
      )
    )[0].pendingQuestionMessageId as string | null;

  const readMessages = (id: string) =>
    global.testDataSource.query(
      `SELECT id, role, "senderWorkspaceMemberId", "senderApplicationId"
       FROM "${schema}"."inboxMessage" WHERE "threadId" = $1
       ORDER BY "processedAt" ASC, "createdAt" ASC`,
      [id],
    );

  beforeAll(async () => {
    application = await setupApplicationWithResources({
      name: 'Inbox Application',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
    });
    jest.useRealTimers();

    const tokenPair = await generateApplicationTokenPair({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      applicationId: application.id,
    });

    applicationToken = tokenPair.applicationAccessToken.token;

    const aiModelRegistryService =
      getAppProviderByClassName<AiModelRegistryService>(
        'AiModelRegistryService',
      );

    spies.push(
      jest
        .spyOn(aiModelRegistryService, 'getAvailableModels')
        .mockReturnValue([{ modelId: 'test-model' }] as never),
      jest
        .spyOn(aiModelRegistryService, 'validateModelAvailabilityOrThrow')
        .mockReturnValue(undefined as never),
    );
    spies.push(
      jest
        .spyOn(
          global.app.get<MessageQueueService>(
            getQueueToken(MessageQueue.aiStreamQueue),
          ),
          'add',
        )
        .mockResolvedValue(undefined as never),
    );
    continueRun = jest
      .spyOn(
        getAppProviderByClassName<AgentRunSuspensionService>(
          'AgentRunSuspensionService',
        ),
        'scheduleContinuation',
      )
      .mockResolvedValue(undefined);
    spies.push(continueRun);

    const response = await sendInboxMessage(applicationToken);

    if (response.body.errors !== undefined) {
      throw new Error(
        `Could not send the inbox message: ${JSON.stringify(response.body.errors)}`,
      );
    }

    threadId = response.body.data.sendInboxMessage.threadId;
  });

  afterAll(async () => {
    spies.forEach((spy) => spy.mockRestore());

    if (threadId !== undefined) {
      await makeMetadataApiRequest({
        query: parse(
          'mutation Stop($threadId: UUID!) { stopAgentChatStream(threadId: $threadId) }',
        ),
        variables: { threadId },
      });
      await destroyInboxThread({ threadId });
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: application.universalIdentifier,
    });
  });

  it('refuses to propose a record call the application could not run itself', async () => {
    const response = await sendInboxMessage(applicationToken, {
      threadKey: `inbox-thread-${uuidv4()}`,
      toolCall: {
        toolName: 'propose_tool_call',
        input: {
          toolName: 'update_one_opportunity',
          arguments: { id: OPPORTUNITY_DATA_SEED_IDS.ID_1, stage: 'WON' },
          summary: 'Mark the deal as won',
        },
      },
    });

    expect(JSON.stringify(response.body.errors)).toContain('not available');
  });

  it('rejects a member session', async () => {
    const response = await sendInboxMessage(APPLE_JANE_ADMIN_ACCESS_TOKEN);

    expect(response.body.errors).toBeDefined();
  });

  it('opens a conversation for the member that starts with the application message', async () => {
    const [thread] = await global.testDataSource.query(
      `SELECT title, "workspaceMemberId", "pendingQuestionMessageId"
       FROM "${schema}"."inboxThread" WHERE id = $1`,
      [threadId],
    );
    const messages = await readMessages(threadId);

    expect(thread).toMatchObject({
      title: input.title,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
    });
    expect(messages).toEqual([
      expect.objectContaining({
        role: 'system',
        senderWorkspaceMemberId: null,
        senderApplicationId: null,
      }),
      expect.objectContaining({
        role: 'assistant',
        senderApplicationId: application.id,
      }),
    ]);
    expect(thread.pendingQuestionMessageId).toBe(messages[1].id);
  });

  it('returns the same conversation when sent again with the same key', async () => {
    const response = await sendInboxMessage(applicationToken);

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.sendInboxMessage.threadId).toBe(threadId);
    expect(await readMessages(threadId)).toHaveLength(2);
  });

  it('refuses another question while an earlier one waits on the member', async () => {
    const pendingQuestionMessageId = await readPendingQuestionMessageId();
    const response = await sendInboxMessage(applicationToken, {
      idempotencyKey: 'second-question',
    });

    expect(JSON.stringify(response.body.errors)).toContain(
      'THREAD_AWAITING_ANSWER',
    );
    expect(await readPendingQuestionMessageId()).toBe(pendingQuestionMessageId);
  });

  it('posts a follow-up message in the same conversation', async () => {
    const pendingQuestionMessageId = await readPendingQuestionMessageId();
    const response = await sendInboxMessage(applicationToken, {
      idempotencyKey: 'transcript-ready',
      text: 'The transcript is ready too.',
      toolCall: null,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.sendInboxMessage.threadId).toBe(threadId);
    expect(await readMessages(threadId)).toHaveLength(3);
    expect(await readPendingQuestionMessageId()).toBe(pendingQuestionMessageId);
  });

  it('adds the members a later send lists to the same conversation', async () => {
    const response = await sendInboxMessage(applicationToken, {
      workspaceMemberIds: [
        WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
        WORKSPACE_MEMBER_DATA_SEED_IDS.TIM,
      ],
      idempotencyKey: 'shared-with-tim',
      text: 'Tim joins the conversation.',
      toolCall: null,
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.sendInboxMessage.threadId).toBe(threadId);
    expect(
      await global.testDataSource.query(
        `SELECT "isSubscribed" FROM "${schema}"."inboxThreadParticipant"
         WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
        [threadId, WORKSPACE_MEMBER_DATA_SEED_IDS.TIM],
      ),
    ).toEqual([{ isSubscribed: true }]);
  });

  it('gives a new conversation to the first member listed as its owner, and assigns no one', async () => {
    const response = await sendInboxMessage(applicationToken, {
      workspaceMemberIds: [
        WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
        WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
      ],
      threadKey: `inbox-thread-${uuidv4()}`,
      toolCall: null,
    });

    expect(response.body.errors).toBeUndefined();

    const sharedThreadId = response.body.data.sendInboxMessage.threadId;

    try {
      expect(
        await global.testDataSource.query(
          `SELECT "workspaceMemberId", "assigneeId" FROM "${schema}"."inboxThread" WHERE id = $1`,
          [sharedThreadId],
        ),
      ).toEqual([
        {
          workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          assigneeId: null,
        },
      ]);
    } finally {
      await destroyInboxThread({
        threadId: sharedThreadId,
        token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
      });
    }
  });

  it('refuses a member who cannot have the conversation', async () => {
    const response = await sendInboxMessage(applicationToken, {
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE, uuidv4()],
      idempotencyKey: 'shared-with-a-stranger',
      toolCall: null,
    });

    expect(JSON.stringify(response.body.errors)).toContain('THREAD_NOT_FOUND');
  });

  it('keeps a single waiting question when two are sent at once', async () => {
    const threadKey = `inbox-thread-${uuidv4()}`;
    const responses = await Promise.all(
      ['first-question', 'second-question'].map((idempotencyKey) =>
        sendInboxMessage(applicationToken, { threadKey, idempotencyKey }),
      ),
    );
    const sentResponses = responses.filter(
      (response) => response.body.errors === undefined,
    );
    const concurrentThreadId =
      sentResponses[0]?.body.data.sendInboxMessage.threadId;

    try {
      expect(sentResponses).toHaveLength(1);
      expect(
        JSON.stringify(
          responses.find((response) => response.body.errors !== undefined)?.body
            .errors,
        ),
      ).toContain('THREAD_AWAITING_ANSWER');
      expect(await readMessages(concurrentThreadId)).toHaveLength(2);
    } finally {
      if (concurrentThreadId !== undefined) {
        await destroyInboxThread({ threadId: concurrentThreadId });
      }
    }
  });

  it('writes nothing for a message whose parts fail, and completes it on retry', async () => {
    const threadKey = `inbox-thread-${uuidv4()}`;
    // The app runs in Jest's global setup, so its repository class is not the
    // one this file would import.
    const workspaceOrmManager = getAppProviderByClassName<WorkspaceOrmManager>(
      'WorkspaceOrmManager',
    );
    const workspaceRepositoryPrototype: WorkspaceRepository =
      await workspaceOrmManager.executeInWorkspaceContext(
        () =>
          Object.getPrototypeOf(
            workspaceOrmManager.getRepositoryWithoutPermissionChecks(
              'inboxMessagePart',
            ),
          ),
        buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
        { lite: true },
      );
    const insert = workspaceRepositoryPrototype.insert;
    let partWriteCount = 0;
    const failMessagePartsSpy = jest
      .spyOn(workspaceRepositoryPrototype, 'insert')
      .mockImplementation(function (
        this: WorkspaceRepository,
        ...args: Parameters<WorkspaceRepository['insert']>
      ) {
        const { tableShape } = (
          this as unknown as {
            options: { tableShape: { nameSingular: string } };
          }
        ).options;

        // The opener's parts come first, then the application message's.
        if (
          tableShape.nameSingular === 'inboxMessagePart' &&
          ++partWriteCount === 2
        ) {
          return Promise.reject(new Error('Message parts write failed'));
        }

        return insert.apply(this, args);
      });

    let failedResponse;

    try {
      failedResponse = await sendInboxMessage(applicationToken, { threadKey });
    } finally {
      failMessagePartsSpy.mockRestore();
    }

    const { threadId: failedThreadId } = buildInboxMessageIds({
      senderKey: `application:${application.id}`,
      threadKey,
      idempotencyKey: input.idempotencyKey,
    });

    try {
      expect(failedResponse.body.errors).toBeDefined();
      expect(await readMessages(failedThreadId)).toHaveLength(1);
      expect(
        (
          await global.testDataSource.query(
            `SELECT "pendingQuestionMessageId" FROM "${schema}"."inboxThread" WHERE id = $1`,
            [failedThreadId],
          )
        )[0].pendingQuestionMessageId,
      ).toBeNull();

      const retryResponse = await sendInboxMessage(applicationToken, {
        threadKey,
      });
      const messages = await readMessages(failedThreadId);
      const [assistantParts] = await global.testDataSource.query(
        `SELECT COUNT(*)::int AS count FROM "${schema}"."inboxMessagePart" WHERE "messageId" = $1`,
        [messages[1]?.id],
      );

      expect(retryResponse.body.errors).toBeUndefined();
      expect(retryResponse.body.data.sendInboxMessage.threadId).toBe(
        failedThreadId,
      );
      expect(messages).toHaveLength(2);
      expect(assistantParts.count).toBe(2);
    } finally {
      await destroyInboxThread({ threadId: failedThreadId });
    }
  });

  it('lets the member answer the question and goes on as them', async () => {
    const pendingQuestionMessageId = await readPendingQuestionMessageId();
    const response = await answerToolCall({
      toolCall: {
        threadId,
        toolCallId: `call_${pendingQuestionMessageId!.replace(/-/g, '')}`,
      },
      response: { selectedOptionIndices: [0] },
    });

    expect(response.body.errors).toBeUndefined();
    expect(continueRun).toHaveBeenLastCalledWith(
      expect.objectContaining({
        threadId,
        outcome: {
          type: 'ANSWERED',
          answer: expect.objectContaining({
            answeredBy: {
              userWorkspaceId: USER_WORKSPACE_DATA_SEED_IDS.JANE,
              applicationId: null,
              limits: [],
            },
          }),
        },
      }),
    );
  });

  it('stacks several calls in one message and goes on only after the last answer', async () => {
    const threadKey = `inbox-thread-${uuidv4()}`;
    const idempotencyKey = 'call-recap';
    const { threadId: stackThreadId, messageId } = buildInboxMessageIds({
      senderKey: `application:${application.id}`,
      threadKey,
      idempotencyKey,
    });
    const [followUpCallId, pricingCallId, questionCallId] = [0, 1, 2].map(
      (position) => buildInboxMessageToolCallId({ messageId, position }),
    );
    const findStackContinuations = () =>
      continueRun.mock.calls.filter(
        ([continuation]) => continuation?.threadId === stackThreadId,
      );
    const answer = ({
      toolCallId,
      response,
    }: {
      toolCallId: string;
      response: Record<string, unknown>;
    }) =>
      answerToolCall({
        toolCall: { threadId: stackThreadId, toolCallId },
        response,
      });

    try {
      const response = await sendInboxMessage(applicationToken, {
        threadKey,
        idempotencyKey,
        toolCall: null,
        toolCalls: [
          proposeEmail('Follow-up'),
          proposeEmail('Pricing'),
          { toolName: 'ask_question', input: QUESTION },
        ],
      });

      expect(response.body.errors).toBeUndefined();
      expect(
        await global.testDataSource.query(
          `SELECT type, "toolCallId" FROM "${schema}"."inboxMessagePart"
           WHERE "messageId" = $1 ORDER BY "orderIndex" ASC`,
          [messageId],
        ),
      ).toEqual([
        { type: 'text', toolCallId: null },
        { type: 'tool-propose_tool_call', toolCallId: followUpCallId },
        { type: 'tool-propose_tool_call', toolCallId: pricingCallId },
        { type: 'tool-ask_question', toolCallId: questionCallId },
      ]);
      expect(await readPendingQuestionMessageId(stackThreadId)).toBe(messageId);

      for (const toolCallId of [followUpCallId, pricingCallId]) {
        const answerResponse = await answer({
          toolCallId,
          response: { decision: 'reject' },
        });

        expect(answerResponse.body.errors).toBeUndefined();
        expect(await readPendingQuestionMessageId(stackThreadId)).toBe(
          messageId,
        );
      }

      expect(findStackContinuations()).toHaveLength(0);

      const lastAnswerResponse = await answer({
        toolCallId: questionCallId,
        response: { selectedOptionIndices: [0] },
      });

      expect(lastAnswerResponse.body.errors).toBeUndefined();
      expect(await readPendingQuestionMessageId(stackThreadId)).toBeNull();
      expect(findStackContinuations()).toHaveLength(1);
    } finally {
      await makeMetadataApiRequest({
        query: parse(
          'mutation Stop($threadId: UUID!) { stopAgentChatStream(threadId: $threadId) }',
        ),
        variables: { threadId: stackThreadId },
      });
      await destroyInboxThread({ threadId: stackThreadId });
    }
  });

  it.each([
    [
      'toolCall and toolCalls together',
      { toolCalls: [proposeEmail('Follow-up')] },
    ],
    [
      'more than ten calls',
      {
        toolCall: null,
        toolCalls: Array.from({ length: 11 }, (_, index) =>
          proposeEmail(`Email ${index}`),
        ),
      },
    ],
  ])('refuses %s without opening a conversation', async (_, overrides) => {
    const threadKey = `inbox-thread-${uuidv4()}`;
    const response = await sendInboxMessage(applicationToken, {
      threadKey,
      ...overrides,
    });

    expect(JSON.stringify(response.body.errors)).toContain(
      'Invalid inbox message tool calls',
    );
    expect(
      await readMessages(
        buildInboxThreadId({
          senderKey: `application:${application.id}`,
          threadKey,
        }),
      ),
    ).toHaveLength(0);
  });

  describe('with members mentioned in its text', () => {
    const { JANE, JONY } = WORKSPACE_MEMBER_DATA_SEED_IDS;

    const mention = (workspaceMemberId: string) =>
      formatRecordReference({
        objectNameSingular: 'workspaceMember',
        recordId: workspaceMemberId,
        displayName: 'Teammate',
      });

    const buildThreadId = (threadKey: string) =>
      buildInboxThreadId({
        senderKey: `application:${application.id}`,
        threadKey,
      });

    it('mentions every member it names, the owner too, once for a message sent twice at once', async () => {
      const threadKey = `inbox-thread-${uuidv4()}`;
      const mentionThreadId = buildThreadId(threadKey);
      const eventSpy = spyOnParticipantEvents();

      try {
        const responses = await Promise.all(
          [1, 2].map(() =>
            sendInboxMessage(applicationToken, {
              toolCall: null,
              threadKey,
              idempotencyKey: 'review-request',
              text: `${mention(JONY)}, ${mention(JANE)} and ${mention(JONY)} again: the deck is ready.`,
            }),
          ),
        );

        expect(responses.map(({ body }) => body.errors)).toEqual([
          undefined,
          undefined,
        ]);
        expect(await readMessages(mentionThreadId)).toHaveLength(2);
        expect(
          await findMyParticipant(
            mentionThreadId,
            APPLE_JONY_MEMBER_ACCESS_TOKEN,
          ),
        ).toMatchObject({
          isSubscribed: true,
          lastReadAt: null,
          lastMentionedAt: expect.any(String),
          mentionsResolvedAt: null,
        });
        expect(await findMyParticipant(mentionThreadId)).toMatchObject({
          lastReadAt: null,
          lastMentionedAt: expect.any(String),
          mentionsResolvedAt: null,
        });
        expect(
          findParticipantEvents(eventSpy, mentionThreadId)
            .map(({ action }) => action)
            .sort(),
        ).toEqual(['created', 'created', 'updated']);
      } finally {
        eventSpy.mockRestore();
        await destroyInboxThread({ threadId: mentionThreadId });
      }
    });

    it('mentions a member again for a new message, never for a message sent again', async () => {
      const threadKey = `inbox-thread-${uuidv4()}`;
      const mentionThreadId = buildThreadId(threadKey);
      const sendComment = (
        idempotencyKey: string,
        mentionedWorkspaceMemberId = JONY,
      ) =>
        sendInboxMessage(applicationToken, {
          toolCall: null,
          threadKey,
          idempotencyKey,
          text: `${mention(mentionedWorkspaceMemberId)}, can you check the figures?`,
        });
      const findJonyParticipant = () =>
        findMyParticipant(mentionThreadId, APPLE_JONY_MEMBER_ACCESS_TOKEN);

      try {
        await sendComment('comment:1');
        await runInboxAction('READ', mentionThreadId, {
          token: APPLE_JONY_MEMBER_ACCESS_TOKEN,
        });

        const resolvedParticipant = await findJonyParticipant();

        expect((await sendComment('comment:1')).body.errors).toBeUndefined();
        expect(await findJonyParticipant()).toMatchObject({
          lastMentionedAt: resolvedParticipant?.lastMentionedAt,
          mentionsResolvedAt: resolvedParticipant?.mentionsResolvedAt,
        });

        expect(
          (await sendComment('comment:1', JANE)).body.errors,
        ).toBeUndefined();
        expect(await findMyParticipant(mentionThreadId)).toMatchObject({
          lastMentionedAt: null,
        });

        await sendComment('comment:2');

        expect(
          new Date((await findJonyParticipant())!.lastMentionedAt!).getTime(),
        ).toBeGreaterThan(
          new Date(resolvedParticipant!.mentionsResolvedAt!).getTime(),
        );
      } finally {
        await destroyInboxThread({ threadId: mentionThreadId });
      }
    });

    it('sends the message and skips a mentioned member who cannot have the conversation', async () => {
      const threadKey = `inbox-thread-${uuidv4()}`;
      const mentionThreadId = buildThreadId(threadKey);

      try {
        const response = await sendInboxMessage(applicationToken, {
          toolCall: null,
          threadKey,
          idempotencyKey: 'stranger',
          text: `${mention(uuidv4())}, can you check the figures?`,
        });

        expect(response.body.errors).toBeUndefined();
        expect(await readMessages(mentionThreadId)).toHaveLength(2);
      } finally {
        await destroyInboxThread({ threadId: mentionThreadId });
      }
    });
  });

  describe('with an assignee', () => {
    const { JONY, TIM } = WORKSPACE_MEMBER_DATA_SEED_IDS;

    const sendAssigned = (
      threadKey: string,
      overrides: Record<string, unknown> = {},
    ) =>
      sendInboxMessage(applicationToken, {
        threadKey,
        toolCall: null,
        assigneeWorkspaceMemberId: TIM,
        ...overrides,
      });

    const buildThreadId = (threadKey: string) =>
      buildInboxThreadId({
        senderKey: `application:${application.id}`,
        threadKey,
      });

    const readAssigneeId = async (id: string) =>
      (
        await global.testDataSource.query<{ assigneeId: string | null }[]>(
          `SELECT "assigneeId" FROM "${schema}"."inboxThread" WHERE id = $1`,
          [id],
        )
      )[0]?.assigneeId;

    it('assigns the conversation it opens to a member it does not list, who follows it unread', async () => {
      const threadKey = `inbox-thread-${uuidv4()}`;
      const assignedThreadId = buildThreadId(threadKey);

      try {
        const response = await sendAssigned(threadKey);

        expect(response.body.errors).toBeUndefined();

        const [thread] = await global.testDataSource.query(
          `SELECT "assigneeId", "writerWorkspaceMemberIds" FROM "${schema}"."inboxThread" WHERE id = $1`,
          [assignedThreadId],
        );

        expect(thread.assigneeId).toBe(TIM);
        expect(thread.writerWorkspaceMemberIds).toContain(TIM);
        expect(
          await global.testDataSource.query(
            `SELECT "isSubscribed", "archivedAt", "lastReadAt" FROM "${schema}"."inboxThreadParticipant"
             WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
            [assignedThreadId, TIM],
          ),
        ).toEqual([{ isSubscribed: true, archivedAt: null, lastReadAt: null }]);
      } finally {
        await destroyInboxThread({ threadId: assignedThreadId });
      }
    });

    it('leaves the assignee alone on a later send', async () => {
      const threadKey = `inbox-thread-${uuidv4()}`;
      const assignedThreadId = buildThreadId(threadKey);

      try {
        await sendAssigned(threadKey);

        const response = await sendAssigned(threadKey, {
          idempotencyKey: 'follow-up',
          assigneeWorkspaceMemberId: JONY,
        });

        expect(response.body.errors).toBeUndefined();
        expect(await readAssigneeId(assignedThreadId)).toBe(TIM);
        expect(await readMessages(assignedThreadId)).toHaveLength(3);
      } finally {
        await destroyInboxThread({ threadId: assignedThreadId });
      }
    });

    it('assigns the conversation when the message that failed to open it is retried', async () => {
      const threadKey = `inbox-thread-${uuidv4()}`;
      const assignedThreadId = buildThreadId(threadKey);
      const failAssignmentSpy = jest
        .spyOn(
          getAppProviderByClassName<InboxThreadService>('InboxThreadService'),
          'setAssigneeOrThrow',
        )
        .mockRejectedValueOnce(new Error('Assignment failed'));

      let failedResponse;

      try {
        failedResponse = await sendAssigned(threadKey);
      } finally {
        failAssignmentSpy.mockRestore();
      }

      try {
        expect(failedResponse.body.errors).toBeDefined();
        expect(await readAssigneeId(assignedThreadId)).toBeNull();

        const retryResponse = await sendAssigned(threadKey);

        expect(retryResponse.body.errors).toBeUndefined();
        expect(await readAssigneeId(assignedThreadId)).toBe(TIM);
      } finally {
        await destroyInboxThread({ threadId: assignedThreadId });
      }
    });

    it('refuses an assignee who cannot reply, and writes nothing', async () => {
      const threadKey = `inbox-thread-${uuidv4()}`;

      const response = await sendAssigned(threadKey, {
        assigneeWorkspaceMemberId: uuidv4(),
      });

      expect(JSON.stringify(response.body.errors)).toContain(
        'CHAT_THREAD_ASSIGNEE_CANNOT_REPLY',
      );
      expect(await readAssigneeId(buildThreadId(threadKey))).toBeUndefined();
    });
  });
});

describe('Proposing a record call as an application', () => {
  let application: ApplicationWithResources;
  let applicationToken: string;
  let threadId: string | undefined;
  const opportunityId = uuidv4();

  beforeAll(async () => {
    await makeGraphqlApiRequest(
      createOneOperationFactory({
        objectMetadataSingularName: 'opportunity',
        gqlFields: 'id',
        data: { id: opportunityId, name: 'Inbox proposal deal' },
      }),
    );

    application = await setupApplicationWithResources({
      name: 'Inbox Record Application',
      permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
      canReadAndUpdateAllObjectRecords: true,
    });
    jest.useRealTimers();

    applicationToken = (
      await generateApplicationTokenPair({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        applicationId: application.id,
      })
    ).applicationAccessToken.token;
  });

  afterAll(async () => {
    await makeGraphqlApiRequest(
      destroyOneOperationFactory({
        objectMetadataSingularName: 'opportunity',
        gqlFields: 'id',
        recordId: opportunityId,
      }),
    );

    if (threadId !== undefined) {
      await destroyInboxThread({ threadId });
    }

    await cleanupApplicationAndAppRegistration({
      applicationUniversalIdentifier: application.universalIdentifier,
    });
  });

  it('proposes an update the application could run, with the values it changes', async () => {
    const response = await makeMetadataApiRequest(
      {
        query: SEND_INBOX_MESSAGE,
        variables: {
          input: {
            workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JANE],
            threadKey: `inbox-thread-${uuidv4()}`,
            idempotencyKey: 'record-proposal',
            title: 'A deal looks won',
            text: 'The signed quote came in.',
            toolCall: {
              toolName: 'propose_tool_call',
              input: {
                toolName: 'update_one_opportunity',
                arguments: { id: opportunityId, stage: 'WON' },
                summary: 'Mark the deal as won',
              },
            },
          },
        },
      },
      applicationToken,
    );

    expect(response.body.errors).toBeUndefined();
    threadId = response.body.data.sendInboxMessage.threadId;

    const [part] = await global.testDataSource.query(
      `SELECT part."toolOutput" FROM "${schema}"."inboxMessagePart" part
       JOIN "${schema}"."inboxMessage" message ON message.id = part."messageId"
       WHERE message."threadId" = $1 AND part."toolName" = 'propose_tool_call'`,
      [threadId],
    );

    const [opportunity] = await global.testDataSource.query(
      `SELECT stage FROM "${schema}"."opportunity" WHERE id = $1`,
      [opportunityId],
    );

    expect(part.toolOutput.result).toMatchObject({
      status: 'pending',
      proposal: {
        toolName: 'update_one_opportunity',
        template: 'recordUpdate',
        objectNameSingular: 'opportunity',
        recordId: opportunityId,
        currentValues: { stage: opportunity.stage },
      },
    });
  });
});
