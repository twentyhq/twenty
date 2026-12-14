import { AgentChatInboxDeliveryReason } from 'src/engine/metadata-modules/ai/ai-chat/enums/agent-chat-inbox-delivery-reason.enum';
import { randomUUID } from 'node:crypto';

import { parse } from 'graphql';
import { buildFallbackProposedToolCall } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { answerToolCall } from 'test/integration/graphql/suites/workflow/utils/answer-tool-call.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { destroyAgentChatThread } from 'test/integration/utils/destroy-agent-chat-thread.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { type MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { getQueueToken } from 'src/engine/core-modules/message-queue/utils/get-queue-token.util';
import { buildProposeToolCallPendingOutput } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/propose-tool-call.pausing-tool';
import { type ToolCallAnswer } from 'src/engine/metadata-modules/ai/ai-tool-call-answer/types/tool-call-answer.type';
import { AgentMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-message-role.enum';
import { type AgentChatInboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-inbox-delivery.service';
import { type AgentChatSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-sharing.service';
import { type AgentChatService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat.service';
import { type AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
import { type AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { createAskQuestionTool } from 'src/engine/metadata-modules/ai/ai-chat/tools/ask-question.tool';
import { type AiModelRegistryService } from 'src/engine/metadata-modules/ai/ai-models/services/ai-model-registry.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { USER_WORKSPACE_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/core/utils/seed-user-workspaces.util';
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

const getFeatureFlagService = () =>
  getAppProviderByClassName<FeatureFlagService>('FeatureFlagService');
const getInboxDeliveryService = () =>
  getAppProviderByClassName<AgentChatInboxDeliveryService>(
    'AgentChatInboxDeliveryService',
  );
const getAgentChatThreadService = () =>
  getAppProviderByClassName<AgentChatThreadService>('AgentChatThreadService');
const getToolRegistryService = () =>
  getAppProviderByClassName<ToolRegistryService>('ToolRegistryService');
const getSharingService = () =>
  getAppProviderByClassName<AgentChatSharingService>('AgentChatSharingService');

const workspaceId = SEED_APPLE_WORKSPACE_ID;
const schema = getWorkspaceSchemaName(workspaceId);
const workspaceMemberId = WORKSPACE_MEMBER_DATA_SEED_IDS.JANE;
const userWorkspaceId = USER_WORKSPACE_DATA_SEED_IDS.JANE;

const QUESTION = {
  header: 'Plan',
  question: 'Which plan should I quote?',
  options: [{ label: 'Pro' }, { label: 'Team' }],
};

const buildProposalInput = (companyName: string) => ({
  toolName: 'create_company',
  arguments: { name: companyName },
  summary: `Create ${companyName}`,
});

describe('Answering a chat tool call', () => {
  const threadId = randomUUID();
  let chat: AgentChatService;
  let enqueueStream: jest.SpyInstance;
  let wasRecordSharingEnabled: boolean;
  const spies: jest.SpyInstance[] = [];

  const pauseOnQuestions = async (...toolCallIds: string[]) => {
    const userMessage = await chat.addMessage({
      workspaceId,
      threadId,
      workspaceMemberId,
      uiMessage: {
        role: AgentMessageRole.USER,
        parts: [{ type: 'text', text: 'Draft a quote' }],
      },
    });

    const assistantMessageId = randomUUID();
    const pendingOutput = await createAskQuestionTool().execute(QUESTION);

    await getAppProviderByClassName<AgentConversationWriterService>(
      'AgentConversationWriterService',
    ).upsertAssistantMessage({
      agentId: null,
      id: assistantMessageId,
      threadId,
      turnId: userMessage.turnId,
      workspaceId,
      parts: toolCallIds.map((toolCallId) => ({
        type: 'tool-ask_question',
        toolCallId,
        state: 'output-available',
        input: QUESTION,
        output: pendingOutput,
      })) as never,
    });

    await global.testDataSource.query(
      `UPDATE "${schema}"."inboxThread" SET "pendingQuestionMessageId" = $1 WHERE id = $2`,
      [assistantMessageId, threadId],
    );

    return { assistantMessageId };
  };

  const pauseOnProposal = async (...toolCallIds: string[]) => {
    await pauseOnQuestions(...toolCallIds);

    for (const toolCallId of toolCallIds) {
      const proposalInput = buildProposalInput(toolCallId);

      await global.testDataSource.query(
        `UPDATE "${schema}"."inboxMessagePart"
         SET "toolName" = 'propose_tool_call', "toolInput" = $2::jsonb,
           "toolOutput" = $3::jsonb
         WHERE "toolCallId" = $1`,
        [
          toolCallId,
          JSON.stringify(proposalInput),
          JSON.stringify(
            buildProposeToolCallPendingOutput(
              buildFallbackProposedToolCall(proposalInput),
            ),
          ),
        ],
      );
    }
  };

  const queueApprovalOf = async ({
    toolCallId,
    approverWorkspaceMemberId,
  }: {
    toolCallId: string;
    approverWorkspaceMemberId: string;
  }) => {
    await global.testDataSource.query(
      `UPDATE "${schema}"."inboxMessagePart"
       SET "toolOutput" = jsonb_set("toolOutput", '{result,status}', '"queued"') || $2::jsonb
       WHERE "toolCallId" = $1`,
      [
        toolCallId,
        JSON.stringify({
          queuedAnswer: {
            output: { decision: 'approve' },
            workspaceMemberId: approverWorkspaceMemberId,
            applicationId: null,
            userSessionVariant: 'standard',
          } satisfies ToolCallAnswer,
        }),
      ],
    );
  };

  const decideOn = ({
    toolCallId,
    decision,
  }: {
    toolCallId: string;
    decision: 'approve' | 'reject';
  }) =>
    answerToolCall({
      toolCall: { threadId, toolCallId },
      response: { decision },
    });

  const mockToolExecution = () => {
    const executeTool = jest
      .spyOn(getToolRegistryService(), 'resolveAndExecute')
      .mockClear()
      .mockResolvedValue({
        success: true,
        message: 'Company created',
        result: {},
      });

    spies.push(executeTool);

    return executeTool;
  };

  const answerQuestions = (toolCallId: string) =>
    answerToolCall({
      toolCall: { threadId, toolCallId },
      response: { selectedOptionIndices: [1] },
    });

  const readPendingQuestionMessageId = async () =>
    (
      await global.testDataSource.query(
        `SELECT "pendingQuestionMessageId" FROM "${schema}"."inboxThread" WHERE id = $1`,
        [threadId],
      )
    )[0].pendingQuestionMessageId;

  const readToolCallResult = async (toolCallId: string) =>
    (
      await global.testDataSource.query(
        `SELECT "toolOutput" FROM "${schema}"."inboxMessagePart" WHERE "toolCallId" = $1`,
        [toolCallId],
      )
    )[0]?.toolOutput?.result;

  const readToolCallStatus = async (toolCallId: string) =>
    (await readToolCallResult(toolCallId))?.status;

  const markAsMentioned = async () => {
    const inboxDeliveryService = getInboxDeliveryService();

    await inboxDeliveryService.deliverThreadToMemberInboxes({
      workspaceId,
      workspaceMemberId,
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      reason: AgentChatInboxDeliveryReason.RECIPIENT,
    });
    await inboxDeliveryService.deliverThreadToMemberInboxes({
      workspaceId,
      workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
      threadId,
      workspaceMemberIds: [workspaceMemberId],
      reason: AgentChatInboxDeliveryReason.MENTION,
    });
  };

  const readMentionState = async (memberId = workspaceMemberId) => {
    const [participant]: {
      lastMentionedAt: Date | null;
      mentionsResolvedAt: Date | null;
    }[] = await global.testDataSource.query(
      `SELECT "lastMentionedAt", "mentionsResolvedAt" FROM "${schema}"."inboxThreadParticipant"
       WHERE "threadId" = $1 AND "workspaceMemberId" = $2`,
      [threadId, memberId],
    );

    return participant;
  };

  const expectMentionResolved = async () => {
    const participant = await readMentionState();

    expect(participant.mentionsResolvedAt).toEqual(participant.lastMentionedAt);
  };

  const stopStream = () =>
    makeMetadataApiRequest({
      query: parse(
        'mutation Stop($threadId: UUID!) { stopAgentChatStream(threadId: $threadId) }',
      ),
      variables: { threadId },
    });

  beforeAll(async () => {
    chat = getAppProviderByClassName<AgentChatService>('AgentChatService');
    wasRecordSharingEnabled = await getFeatureFlagService().isFeatureEnabled(
      FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
      workspaceId,
    );
    await getFeatureFlagService().upsertWorkspaceFeatureFlag({
      workspaceId,
      featureFlag: FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
      value: true,
    });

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
    enqueueStream = jest
      .spyOn(
        global.app.get<MessageQueueService>(
          getQueueToken(MessageQueue.aiStreamQueue),
        ),
        'add',
      )
      .mockResolvedValue(undefined as never);
    spies.push(enqueueStream);

    await getAgentChatThreadService().createThread({
      workspaceId,
      workspaceMemberId,
      id: threadId,
      title: 'Tool call resolution',
    });
  });

  afterAll(async () => {
    spies.forEach((spy) => spy.mockRestore());
    await destroyAgentChatThread({ threadId });
    await getFeatureFlagService().upsertWorkspaceFeatureFlag({
      workspaceId,
      featureFlag: FeatureFlagKey.IS_RECORD_LEVEL_SHARING_ENABLED,
      value: wasRecordSharingEnabled,
    });
  });

  afterEach(async () => {
    await stopStream();
  });

  it('answers the call once, records the answer, stops waiting and resumes the chat', async () => {
    const { assistantMessageId } = await pauseOnQuestions('call-answered');

    expect(await readPendingQuestionMessageId()).toBe(assistantMessageId);

    const response = await answerQuestions('call-answered');

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.answerToolCall.streamId).toEqual(
      expect.any(String),
    );
    expect(await readToolCallStatus('call-answered')).toBe('answered');
    expect(await readPendingQuestionMessageId()).toBeNull();
    expect(enqueueStream).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({
        threadId,
        streamId: response.body.data.answerToolCall.streamId,
        userWorkspaceId,
      }),
      expect.anything(),
    );

    await stopStream();

    const second = await answerQuestions('call-answered');

    expect(JSON.stringify(second.body.errors)).toContain(
      'TOOL_CALL_NOT_PENDING',
    );
  });

  it('resumes the chat only once every question asked together is answered', async () => {
    await pauseOnQuestions('call-first', 'call-last');
    enqueueStream.mockClear();

    const first = await answerQuestions('call-first');

    expect(first.body.errors).toBeUndefined();
    expect(first.body.data.answerToolCall.streamId).toBeNull();
    expect(await readToolCallStatus('call-first')).toBe('answered');
    expect(await readToolCallStatus('call-last')).toBe('pending');
    expect(await readPendingQuestionMessageId()).not.toBeNull();
    expect(enqueueStream).not.toHaveBeenCalled();

    const last = await answerQuestions('call-last');

    expect(last.body.errors).toBeUndefined();
    expect(last.body.data.answerToolCall.streamId).toEqual(expect.any(String));
    expect(await readPendingQuestionMessageId()).toBeNull();
    expect(enqueueStream).toHaveBeenCalledTimes(1);
    expect(enqueueStream).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({
        threadId,
        streamId: last.body.data.answerToolCall.streamId,
      }),
      expect.anything(),
    );
  });

  it('resumes the chat in a turn without a message, recorded as the member who answered', async () => {
    await pauseOnQuestions('call-without-message');
    enqueueStream.mockClear();

    const response = await answerQuestions('call-without-message');

    expect(response.body.errors).toBeUndefined();

    const { messageId, existingTurnId } = enqueueStream.mock.calls[0][1];
    const turnMessages = await global.testDataSource.query(
      `SELECT id FROM "${schema}"."inboxMessage" WHERE "turnId" = $1`,
      [existingTurnId],
    );
    const [turn] = await global.testDataSource.query(
      `SELECT "createdByWorkspaceMemberId" FROM "${schema}"."agentTurn" WHERE id = $1`,
      [existingTurnId],
    );

    expect(messageId).toBeUndefined();
    expect(turnMessages).toEqual([]);
    expect(turn.createdByWorkspaceMemberId).toBe(workspaceMemberId);
  });

  it('resolves only the answering member while another request remains pending', async () => {
    await pauseOnQuestions('mention-first-answer', 'mention-pending-answer');
    await getInboxDeliveryService().deliverThreadToMemberInboxes({
      workspaceId,
      workspaceMemberId,
      threadId,
      workspaceMemberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      reason: AgentChatInboxDeliveryReason.MENTION,
    });
    await markAsMentioned();

    const otherMemberBefore = await readMentionState(
      WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    );
    const response = await answerQuestions('mention-first-answer');

    expect(response.body.errors).toBeUndefined();

    await expectMentionResolved();
    expect(await readMentionState(WORKSPACE_MEMBER_DATA_SEED_IDS.JONY)).toEqual(
      otherMemberBefore,
    );
    expect(await readToolCallStatus('mention-pending-answer')).toBe('pending');
    expect(await readPendingQuestionMessageId()).not.toBeNull();
  });

  it('preserves a new mention arriving while an accepted approval executes', async () => {
    const toolCallId = 'mention-during-approved-execution';

    await pauseOnProposal(toolCallId);
    await markAsMentioned();

    const acceptedMention = await readMentionState();
    const executeTool = jest
      .spyOn(getToolRegistryService(), 'resolveAndExecute')
      .mockImplementationOnce(async () => {
        await expectMentionResolved();
        expect(await readToolCallStatus(toolCallId)).toBe('running');

        await markAsMentioned();

        return { success: true, message: 'Company created', result: {} };
      });

    spies.push(executeTool);

    const response = await answerToolCall({
      toolCall: { threadId, toolCallId },
      response: { decision: 'approve' },
    });

    expect(response.body.errors).toBeUndefined();
    expect(executeTool).toHaveBeenCalledTimes(1);
    expect(await readToolCallStatus(toolCallId)).toBe('approved');

    const participant = await readMentionState();

    expect(participant.mentionsResolvedAt).toEqual(
      acceptedMention.lastMentionedAt,
    );
    expect(participant.lastMentionedAt!.getTime()).toBeGreaterThan(
      participant.mentionsResolvedAt!.getTime(),
    );
  });

  it('records the member who decided on a proposed call', async () => {
    await pauseOnProposal('call-decided');

    const response = await answerToolCall({
      toolCall: { threadId, toolCallId: 'call-decided' },
      response: { decision: 'reject' },
    });

    expect(response.body.errors).toBeUndefined();
    expect(await readToolCallResult('call-decided')).toMatchObject({
      status: 'rejected',
      decidedByWorkspaceMemberId: workspaceMemberId,
    });
  });

  it('runs approved calls only once every call of the step is answered, in proposal order', async () => {
    await pauseOnProposal('batch-first', 'batch-last');
    enqueueStream.mockClear();

    const executeTool = mockToolExecution();

    const first = await decideOn({
      toolCallId: 'batch-last',
      decision: 'approve',
    });

    expect(first.body.errors).toBeUndefined();
    expect(first.body.data.answerToolCall.streamId).toBeNull();
    expect(await readToolCallResult('batch-last')).toMatchObject({
      status: 'queued',
      decidedByWorkspaceMemberId: workspaceMemberId,
    });
    expect(await readToolCallStatus('batch-first')).toBe('pending');
    expect(executeTool).not.toHaveBeenCalled();
    expect(enqueueStream).not.toHaveBeenCalled();

    const last = await decideOn({
      toolCallId: 'batch-first',
      decision: 'approve',
    });

    expect(last.body.errors).toBeUndefined();
    expect(last.body.data.answerToolCall.streamId).toEqual(expect.any(String));
    expect(
      executeTool.mock.calls.map(([, toolArguments]) => toolArguments),
    ).toEqual([{ name: 'batch-first' }, { name: 'batch-last' }]);

    for (const toolCallId of ['batch-first', 'batch-last']) {
      expect(await readToolCallResult(toolCallId)).toMatchObject({
        status: 'approved',
        decidedByWorkspaceMemberId: workspaceMemberId,
      });
    }

    expect(await readPendingQuestionMessageId()).toBeNull();
    expect(enqueueStream).toHaveBeenCalledTimes(1);

    executeTool.mockRestore();
  });

  it('runs the queued approvals when the last answer of the step is a rejection', async () => {
    await pauseOnProposal('rejection-last-approved', 'rejection-last-rejected');

    const executeTool = mockToolExecution();

    await decideOn({
      toolCallId: 'rejection-last-approved',
      decision: 'approve',
    });

    const last = await decideOn({
      toolCallId: 'rejection-last-rejected',
      decision: 'reject',
    });

    expect(last.body.errors).toBeUndefined();
    expect(last.body.data.answerToolCall.streamId).toEqual(expect.any(String));
    expect(executeTool).toHaveBeenCalledTimes(1);
    expect(await readToolCallStatus('rejection-last-approved')).toBe(
      'approved',
    );
    expect(await readToolCallStatus('rejection-last-rejected')).toBe(
      'rejected',
    );
    expect(await readPendingQuestionMessageId()).toBeNull();

    executeTool.mockRestore();
  });

  it('runs each queued approval as the member who approved it', async () => {
    expect(
      await getSharingService().shareThreadWithMembers({
        workspaceId,
        workspaceMemberId,
        threadId,
        memberIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      }),
    ).toEqual([WORKSPACE_MEMBER_DATA_SEED_IDS.JONY]);

    await pauseOnProposal('approved-by-jony', 'approved-by-jane');
    await queueApprovalOf({
      toolCallId: 'approved-by-jony',
      approverWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    const executeTool = mockToolExecution();

    const last = await decideOn({
      toolCallId: 'approved-by-jane',
      decision: 'approve',
    });

    expect(last.body.errors).toBeUndefined();
    expect(
      executeTool.mock.calls.map(([, toolArguments, toolContext]) => [
        toolArguments?.name,
        toolContext.userWorkspaceId,
      ]),
    ).toEqual([
      ['approved-by-jony', USER_WORKSPACE_DATA_SEED_IDS.JONY],
      ['approved-by-jane', userWorkspaceId],
    ]);
    expect(
      executeTool.mock.calls.map(
        ([, , toolContext]) => toolContext.authContext,
      ),
    ).toMatchObject([
      { workspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY },
      { workspaceMemberId },
    ]);
    expect(await readToolCallResult('approved-by-jony')).toMatchObject({
      status: 'approved',
      decidedByWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
    });

    executeTool.mockRestore();
  });

  it('does not run a queued approval whose approver cannot write to the chat', async () => {
    await pauseOnProposal('approved-by-guest', 'approved-after-guest');
    await queueApprovalOf({
      toolCallId: 'approved-by-guest',
      approverWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
    });

    const executeTool = mockToolExecution();

    const last = await decideOn({
      toolCallId: 'approved-after-guest',
      decision: 'approve',
    });

    expect(last.body.errors).toBeUndefined();
    expect(
      executeTool.mock.calls.map(([, toolArguments]) => toolArguments),
    ).toEqual([{ name: 'approved-after-guest' }]);
    expect(await readToolCallResult('approved-by-guest')).toMatchObject({
      status: 'failed',
      decidedByWorkspaceMemberId: WORKSPACE_MEMBER_DATA_SEED_IDS.PHIL,
    });

    executeTool.mockRestore();
  });

  it('does not run a queued approval whose approver no longer has access', async () => {
    const formerMemberId = randomUUID();

    await pauseOnProposal('approved-by-former-member', 'approved-last');
    await queueApprovalOf({
      toolCallId: 'approved-by-former-member',
      approverWorkspaceMemberId: formerMemberId,
    });

    const executeTool = mockToolExecution();

    const last = await decideOn({
      toolCallId: 'approved-last',
      decision: 'approve',
    });

    expect(last.body.errors).toBeUndefined();
    expect(
      executeTool.mock.calls.map(([, toolArguments]) => toolArguments),
    ).toEqual([{ name: 'approved-last' }]);
    expect(await readToolCallResult('approved-by-former-member')).toMatchObject(
      { status: 'failed', decidedByWorkspaceMemberId: formerMemberId },
    );
    expect(await readToolCallStatus('approved-last')).toBe('approved');

    executeTool.mockRestore();
  });

  it('leaves out of the batch another tool whose result reads queued', async () => {
    await pauseOnProposal('response-reads-queued', 'approved-alone');

    const otherToolOutput = {
      success: true,
      message: 'Request sent',
      result: { status: 'queued' },
    };

    await global.testDataSource.query(
      `UPDATE "${schema}"."inboxMessagePart"
       SET "toolName" = 'http_request', "toolInput" = '{}'::jsonb, "toolOutput" = $2::jsonb
       WHERE "toolCallId" = $1`,
      ['response-reads-queued', JSON.stringify(otherToolOutput)],
    );

    const executeTool = mockToolExecution();

    const last = await decideOn({
      toolCallId: 'approved-alone',
      decision: 'approve',
    });

    expect(last.body.errors).toBeUndefined();
    expect(
      executeTool.mock.calls.map(([, toolArguments]) => toolArguments),
    ).toEqual([{ name: 'approved-alone' }]);
    expect(await readToolCallStatus('approved-alone')).toBe('approved');
    expect(await readToolCallResult('response-reads-queued')).toEqual(
      otherToolOutput.result,
    );

    executeTool.mockRestore();
  });

  it('answers the questions of a step in any order', async () => {
    await pauseOnQuestions(
      'unordered-first',
      'unordered-middle',
      'unordered-last',
    );
    enqueueStream.mockClear();

    const middle = await answerQuestions('unordered-middle');

    expect(middle.body.errors).toBeUndefined();
    expect(middle.body.data.answerToolCall.streamId).toBeNull();
    expect(await readToolCallStatus('unordered-first')).toBe('pending');
    expect(await readToolCallStatus('unordered-middle')).toBe('answered');

    const last = await answerQuestions('unordered-last');

    expect(last.body.errors).toBeUndefined();
    expect(await readToolCallStatus('unordered-last')).toBe('answered');
    expect(await readToolCallStatus('unordered-first')).toBe('pending');

    const first = await answerQuestions('unordered-first');

    expect(first.body.errors).toBeUndefined();
    expect(first.body.data.answerToolCall.streamId).toEqual(expect.any(String));
    expect(await readPendingQuestionMessageId()).toBeNull();
    expect(enqueueStream).toHaveBeenCalledTimes(1);
  });

  it('closes every pending call when a message is sent instead of the answers', async () => {
    await pauseOnQuestions('call-skipped-first', 'call-skipped-last');

    const response = await makeMetadataApiRequest({
      query: parse(
        `mutation Send($threadId: UUID!, $text: String!, $messageId: UUID!) {
          sendChatMessage(threadId: $threadId, text: $text, messageId: $messageId) { queued streamId }
        }`,
      ),
      variables: { threadId, text: 'Never mind', messageId: randomUUID() },
    });

    expect(response.body.errors).toBeUndefined();
    expect(response.body.data.sendChatMessage.queued).toBe(false);

    expect(await readPendingQuestionMessageId()).toBeNull();

    for (const toolCallId of ['call-skipped-first', 'call-skipped-last']) {
      expect(await readToolCallStatus(toolCallId)).toBe('skipped');
    }

    const lateAnswer = await answerQuestions('call-skipped-first');

    expect(JSON.stringify(lateAnswer.body.errors)).toContain(
      'TOOL_CALL_NOT_PENDING',
    );
  });

  it('cancels the queued approvals when a message is sent before every call is answered', async () => {
    await pauseOnProposal('cancelled-approved', 'cancelled-pending');

    const executeTool = mockToolExecution();

    await decideOn({ toolCallId: 'cancelled-approved', decision: 'approve' });

    expect(await readToolCallStatus('cancelled-approved')).toBe('queued');

    const response = await makeMetadataApiRequest({
      query: parse(
        `mutation Send($threadId: UUID!, $text: String!, $messageId: UUID!) {
          sendChatMessage(threadId: $threadId, text: $text, messageId: $messageId) { queued streamId }
        }`,
      ),
      variables: { threadId, text: 'Never mind', messageId: randomUUID() },
    });

    expect(response.body.errors).toBeUndefined();
    expect(await readPendingQuestionMessageId()).toBeNull();

    for (const toolCallId of ['cancelled-approved', 'cancelled-pending']) {
      expect(await readToolCallStatus(toolCallId)).toBe('skipped');
    }

    expect(executeTool).not.toHaveBeenCalled();

    executeTool.mockRestore();
  });
});
