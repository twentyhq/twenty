import { type AgentHumanReview } from 'twenty-shared/ai';

import { AgentTriggerConversationService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-conversation.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

const WORKSPACE_ID = 'workspace-id';
const MEMBER_REVIEW: AgentHumanReview = {
  reviewer: { type: 'WORKSPACE_MEMBER', workspaceMemberId: 'member-id' },
  instructions: 'Before emailing a customer',
};
const CHANNEL_REVIEW: AgentHumanReview = {
  reviewer: { type: 'INBOX_CHANNEL', inboxChannelId: 'channel-id' },
};
const TRIGGER = {
  universalIdentifier: 'trigger-id',
  conversation: { scope: 'TRIGGER' },
} as const;

const buildAgent = (humanReview: AgentHumanReview | null) => ({
  id: '20202020-0000-4000-8000-000000000001',
  applicationId: '20202020-0000-4000-8000-000000000002',
  label: 'Lead qualifier',
  humanReview,
});

const buildService = ({
  isInboxEnabled = true,
  isWaiting = false,
  channelIds = ['channel-id'],
  memberIdsWithAiAccess = ['member-id'],
} = {}) => {
  const openConversation = jest.fn().mockResolvedValue({
    status: 'OPENED',
    threadId: 'reviewed-thread-id',
    isCreated: true,
  });

  const service = new AgentTriggerConversationService(
    { openConversation } as never,
    {
      findConversationWait: jest.fn().mockResolvedValue({ isWaiting }),
    } as never,
    { isFeatureEnabled: jest.fn().mockResolvedValue(isInboxEnabled) } as never,
    {
      findParticipantIdsWithAiAccess: jest
        .fn()
        .mockResolvedValue(new Set(memberIdsWithAiAccess)),
    } as never,
    {
      getOrRecompute: jest.fn().mockResolvedValue({
        flatAgentChatChannelMaps: {
          universalIdentifierById: Object.fromEntries(
            channelIds.map((channelId) => [channelId, channelId]),
          ),
        },
      }),
    } as never,
  );

  return { service, openConversation };
};

describe('AgentTriggerConversationService', () => {
  it('opens the conversation with the member who reviews', async () => {
    const { service, openConversation } = buildService();

    await expect(
      service.openConversation({
        workspaceId: WORKSPACE_ID,
        agent: buildAgent(MEMBER_REVIEW),
        trigger: TRIGGER,
      }),
    ).resolves.toEqual({
      conversation: { threadId: 'reviewed-thread-id', isCreated: true },
      humanReview: MEMBER_REVIEW,
    });
    expect(openConversation).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientWorkspaceMemberId: 'member-id',
        threadKey: 'trigger:trigger-id:reviewer:member-id',
      }),
    );
  });

  it('opens the conversation in the channel that reviews', async () => {
    const { service, openConversation } = buildService();

    const { humanReview } = await service.openConversation({
      workspaceId: WORKSPACE_ID,
      agent: buildAgent(CHANNEL_REVIEW),
      trigger: TRIGGER,
    });

    expect(humanReview).toEqual(CHANNEL_REVIEW);
    expect(openConversation).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientWorkspaceMemberId: null,
        recipientInboxChannelId: 'channel-id',
      }),
    );
  });

  it('runs without a reviewer when the agent has none', async () => {
    const { service, openConversation } = buildService();

    const { humanReview } = await service.openConversation({
      workspaceId: WORKSPACE_ID,
      agent: buildAgent(null),
      trigger: TRIGGER,
    });

    expect(humanReview).toBeNull();
    expect(openConversation).not.toHaveBeenCalled();
  });

  it.each([
    ['the inbox is off', { isInboxEnabled: false }, MEMBER_REVIEW],
    ['the member lost AI access', { memberIdsWithAiAccess: [] }, MEMBER_REVIEW],
    ['the channel was deleted', { channelIds: [] }, CHANNEL_REVIEW],
  ])('runs without a reviewer when %s', async (_, options, review) => {
    const { service, openConversation } = buildService(options);

    const { humanReview } = await service.openConversation({
      workspaceId: WORKSPACE_ID,
      agent: buildAgent(review),
      trigger: TRIGGER,
    });

    expect(humanReview).toBeNull();
    expect(openConversation).not.toHaveBeenCalled();
  });

  it('runs without a reviewer who can no longer have a conversation', async () => {
    const { service, openConversation } = buildService();

    openConversation.mockRejectedValue(
      new AiException('Thread not found', AiExceptionCode.THREAD_NOT_FOUND),
    );

    const { conversation, humanReview } = await service.openConversation({
      workspaceId: WORKSPACE_ID,
      agent: buildAgent(MEMBER_REVIEW),
      trigger: TRIGGER,
    });

    expect(humanReview).toBeNull();
    expect(conversation.threadId).not.toBe('reviewed-thread-id');
  });

  it('fails the firing on any other error, so it is not run unreviewed', async () => {
    const { service, openConversation } = buildService();

    openConversation.mockRejectedValue(new Error('Connection lost'));

    await expect(
      service.openConversation({
        workspaceId: WORKSPACE_ID,
        agent: buildAgent(MEMBER_REVIEW),
        trigger: TRIGGER,
      }),
    ).rejects.toThrow('Connection lost');
  });
});
