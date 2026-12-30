import { Injectable, Logger } from '@nestjs/common';

import { type AgentHumanReview } from 'twenty-shared/ai';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { AgentCallerConversationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-caller-conversation.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { type AgentRunConversation } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-conversation.type';
import { buildAgentRunThreadId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-thread-id.util';
import { type RunnableAgentTrigger } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/runnable-agent-trigger.type';
import { buildAgentTriggerThreadKey } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-thread-key.util';
import { type AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type OpenAgentTriggerConversationArgs = {
  workspaceId: string;
  agent: Pick<AgentEntity, 'id' | 'applicationId' | 'label' | 'humanReview'>;
  trigger: Pick<RunnableAgentTrigger, 'universalIdentifier' | 'conversation'>;
};

@Injectable()
export class AgentTriggerConversationService {
  private readonly logger = new Logger(AgentTriggerConversationService.name);

  constructor(
    private readonly agentCallerConversationService: AgentCallerConversationService,
    private readonly agentRunSuspensionService: AgentRunSuspensionService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly inboxSharingService: InboxSharingService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  // The reviewer comes back only when they can be asked, so a run never waits on someone who cannot answer
  async openConversation(args: OpenAgentTriggerConversationArgs): Promise<{
    conversation: AgentRunConversation;
    humanReview: AgentHumanReview | null;
  }> {
    const { workspaceId, agent } = args;
    const { humanReview } = agent;

    if (
      isDefined(humanReview) &&
      (await this.featureFlagService.isFeatureEnabled(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        workspaceId,
      ))
    ) {
      const conversation = await this.openReviewedConversation({
        ...args,
        reviewer: humanReview.reviewer,
      });

      if (isDefined(conversation)) {
        return { conversation, humanReview };
      }

      this.logger.warn(
        `The reviewer of agent ${agent.id} of workspace ${workspaceId} cannot be asked, so its run goes on without one`,
      );
    }

    return {
      conversation: await this.findUnreviewedConversation(args),
      humanReview: null,
    };
  }

  // Keyed by reviewer, so a new reviewer is not handed the conversation of the one before
  private async openReviewedConversation({
    workspaceId,
    agent,
    trigger,
    reviewer,
  }: OpenAgentTriggerConversationArgs & {
    reviewer: AgentHumanReview['reviewer'];
  }): Promise<AgentRunConversation | null> {
    const isChannelReviewer = reviewer.type === 'INBOX_CHANNEL';
    const canReview = isChannelReviewer
      ? await this.isExistingChannel({
          workspaceId,
          inboxChannelId: reviewer.inboxChannelId,
        })
      : await this.canMemberAnswer({
          workspaceId,
          workspaceMemberId: reviewer.workspaceMemberId,
        });

    if (!canReview) {
      return null;
    }

    const reviewerId = isChannelReviewer
      ? reviewer.inboxChannelId
      : reviewer.workspaceMemberId;
    const buildThreadKey = (
      keyedTrigger: Parameters<typeof buildAgentTriggerThreadKey>[0],
    ) => `${buildAgentTriggerThreadKey(keyedTrigger)}:reviewer:${reviewerId}`;

    try {
      const openedConversation =
        await this.agentCallerConversationService.openConversation({
          workspaceId,
          sender: {
            type: 'agent',
            agentId: agent.id,
            agentLabel: agent.label,
          },
          title: agent.label,
          threadKey: buildThreadKey(trigger),
          fallbackThreadKey: buildThreadKey({
            universalIdentifier: trigger.universalIdentifier,
          }),
          ...(isChannelReviewer
            ? {
                recipientWorkspaceMemberId: null,
                recipientInboxChannelId: reviewer.inboxChannelId,
              }
            : { recipientWorkspaceMemberId: reviewer.workspaceMemberId }),
        });

      return openedConversation.status === 'OPENED'
        ? {
            threadId: openedConversation.threadId,
            isCreated: openedConversation.isCreated,
          }
        : null;
    } catch (error) {
      if (
        error instanceof AiException &&
        error.code === AiExceptionCode.THREAD_NOT_FOUND
      ) {
        return null;
      }

      throw error;
    }
  }

  // Opening a conversation checks only members new to it, not one who has since lost access
  private async canMemberAnswer({
    workspaceId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<boolean> {
    const memberIdsWithAiAccess =
      await this.inboxSharingService.findParticipantIdsWithAiAccess({
        workspaceId,
        memberIds: [workspaceMemberId],
      });

    return memberIdsWithAiAccess.has(workspaceMemberId);
  }

  private async isExistingChannel({
    workspaceId,
    inboxChannelId,
  }: {
    workspaceId: string;
    inboxChannelId: string;
  }): Promise<boolean> {
    const { flatAgentChatChannelMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatAgentChatChannelMaps',
      ]);

    return isDefined(
      flatAgentChatChannelMaps.universalIdentifierById[inboxChannelId],
    );
  }

  // As for a workflow step's keyed conversation: one holding a paused run has no room for
  // another, so the firing starts its own
  private async findUnreviewedConversation({
    workspaceId,
    agent,
    trigger,
  }: OpenAgentTriggerConversationArgs): Promise<AgentRunConversation> {
    const buildThreadId = (threadKey: string) =>
      buildAgentRunThreadId({
        applicationId: agent.applicationId,
        agentId: agent.id,
        threadKey,
      });
    const ownConversation = {
      threadId: buildThreadId(
        buildAgentTriggerThreadKey({
          universalIdentifier: trigger.universalIdentifier,
        }),
      ),
      isCreated: true,
    };

    if (trigger.conversation?.scope !== 'TRIGGER') {
      return ownConversation;
    }

    const threadId = buildThreadId(buildAgentTriggerThreadKey(trigger));
    const { isWaiting } =
      await this.agentRunSuspensionService.findConversationWait({
        workspaceId,
        thread: { id: threadId, pendingQuestionMessageId: null },
      });

    return isWaiting ? ownConversation : { threadId, isCreated: false };
  }
}
