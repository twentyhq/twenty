import { Injectable } from '@nestjs/common';

import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { InboxAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-participation.service';
import { InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { InboxReplyPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-policy.service';
import { InboxStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-streaming.service';
import { InboxTurnPreflightService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-turn-preflight.service';
import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { type InboxAssistantReplyPolicyArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-reply-policy-args.type';
import { type InboxMemberMessageResult } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-result.type';
import { type InboxMemberMessageSendArguments } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-send-arguments.type';
import { InboxMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-status.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';

@Injectable()
export class InboxMemberMessageReplayService {
  constructor(
    private readonly assistantParticipationService: InboxAssistantParticipationService,
    private readonly inboxDeliveryService: InboxDeliveryService,
    private readonly chatStreamingService: InboxStreamingService,
    private readonly turnPreflightService: InboxTurnPreflightService,
    private readonly replyPolicyService: InboxReplyPolicyService,
    private readonly turnRecorderService: AgentTurnRecorderService,
  ) {}

  async replayStoredMessage({
    storedMessage,
    execution,
    addressing,
    ...assistantReplyPolicyArgs
  }: InboxAssistantReplyPolicyArgs &
    Pick<
      InboxMemberMessageSendArguments,
      'actor' | 'execution' | 'addressing'
    > & {
      thread: InboxThreadWorkspaceEntity;
      participation: InboxAssistantParticipation;
      storedMessage: InboxMessageWorkspaceEntity;
    }): Promise<InboxMemberMessageResult> {
    const { actor, thread, participation } = assistantReplyPolicyArgs;

    if (participation.isInitialMessage) {
      await this.assistantParticipationService.persistAssistantParticipation({
        workspaceId: actor.workspaceId,
        thread,
        participation,
      });
    }

    const storedResult = {
      messageId: storedMessage.id,
      isQueued: storedMessage.status === InboxMessageStatus.QUEUED,
      delivery: await this.inboxDeliveryService.deliverMessageToInboxes({
        workspaceId: actor.workspaceId,
        workspaceMemberId: actor.workspaceMemberId,
        threadId: thread.id,
        messageId: storedMessage.id,
        ...addressing,
      }),
    };
    const storedTurn = isDefined(storedMessage.turnId)
      ? await this.turnRecorderService.findTurn({
          workspaceId: actor.workspaceId,
          turnId: storedMessage.turnId,
        })
      : null;

    if (
      storedTurn?.status === AgentTurnStatus.RUNNING &&
      isNonEmptyString(thread.activeStreamId)
    ) {
      return {
        ...storedResult,
        streamId: thread.activeStreamId,
        turnId: storedTurn.id,
      };
    }

    if (
      !participation.isInitialMessage ||
      storedTurn?.status !== AgentTurnStatus.FAILED ||
      !(await this.replyPolicyService.shouldGenerateAssistantReply(
        assistantReplyPolicyArgs,
      ))
    ) {
      return storedResult;
    }

    const restartedTurn = await this.chatStreamingService.retryLastFailedTurn({
      threadId: thread.id,
      userWorkspaceId: actor.userWorkspaceId,
      workspaceMemberId: actor.workspaceMemberId,
      workspace:
        await this.turnPreflightService.getWorkspaceReadyForAgentTurnOrThrow({
          workspaceId: actor.workspaceId,
          userWorkspaceId: actor.userWorkspaceId,
          modelId: execution.modelId,
        }),
      modelId: execution.modelId,
      browsingContext: execution.browsingContext,
    });

    return {
      ...storedResult,
      streamId: restartedTurn.streamId,
      turnId: restartedTurn.turnId,
    };
  }
}
