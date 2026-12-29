import { buildRunLimits } from 'src/engine/core-modules/run-identity/utils/build-run-limits.util';
import { InboxThreadConversationType } from 'twenty-shared/ai';
import { doNotTranslate } from 'twenty-shared/i18n';
import { throwInboxThreadNotFound } from 'src/engine/metadata-modules/ai/ai-chat/utils/throw-inbox-thread-not-found.util';
import { InboxReplyPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-reply-policy.service';
import { InboxMemberMessagePlacement } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-member-message-placement.enum';
import { Injectable } from '@nestjs/common';
import { isUndefined } from '@sniptt/guards';
import { FeatureFlagKey } from 'twenty-shared/types';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';

import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { FeatureFlagService } from 'src/engine/core-modules/feature-flag/services/feature-flag.service';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { InboxAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-participation.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { InboxMemberMessagePartsService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-parts.service';
import { InboxMemberMessageReplayService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-replay.service';
import { InboxMemberMessageWriterService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-writer.service';
import { InboxQueueService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-queue.service';
import { InboxStreamClaimService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-claim.service';
import { InboxStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { InboxStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-streaming.service';
import { InboxThreadLifecycleService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-lifecycle.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxTurnPreflightService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-turn-preflight.service';
import { InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { type InboxMemberMessageResult } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-result.type';
import { type InboxMemberMessageActor } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-actor.type';
import { type InboxMemberMessageSendArguments } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-send-arguments.type';
import { type InboxPreparedMemberMessage } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-prepared-member-message.type';
import { isInboxDirectMessageAddressedWithinPair } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-inbox-direct-message-addressed-within-pair.util';
import { isMessageReachingOtherMembers } from 'src/engine/metadata-modules/ai/ai-chat/utils/is-message-reaching-other-members.util';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

@Injectable()
export class InboxMemberMessageSenderService {
  constructor(
    private readonly chatThreadService: InboxThreadService,
    private readonly assistantParticipationService: InboxAssistantParticipationService,
    private readonly memberMessageWriterService: InboxMemberMessageWriterService,
    private readonly inboxDeliveryService: InboxDeliveryService,
    private readonly chatStreamingService: InboxStreamingService,
    private readonly chatMessageQueueService: InboxQueueService,
    private readonly streamClaimService: InboxStreamClaimService,
    private readonly streamRecoveryService: InboxStreamRecoveryService,
    private readonly turnPreflightService: InboxTurnPreflightService,
    private readonly threadLifecycleService: InboxThreadLifecycleService,
    private readonly runSuspensionService: AgentRunSuspensionService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly featureFlagService: FeatureFlagService,
    private readonly memberMessagePartsService: InboxMemberMessagePartsService,
    private readonly replyPolicyService: InboxReplyPolicyService,
    private readonly inboxService: InboxService,
    private readonly memberMessageReplayService: InboxMemberMessageReplayService,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
  ) {}

  async sendMemberMessage(
    args: InboxMemberMessageSendArguments,
  ): Promise<InboxMemberMessageResult> {
    const { callerAuthContext, target } = args;
    const actor = { ...args.actor, limits: buildRunLimits(callerAuthContext) };
    const application = isUserAuthContext(callerAuthContext)
      ? callerAuthContext.application
      : undefined;

    if (
      !isDefined(application) ||
      isMessageReachingOtherMembers(args) ||
      (await this.chatThreadService.hasThread({
        workspaceId: actor.workspaceId,
        threadId: target.threadId,
      }))
    ) {
      return this.sendMessage({ ...args, actor });
    }

    const memberAuthContext =
      await this.userWorkspaceAuthContextService.resolve({
        workspaceId: actor.workspaceId,
        userWorkspaceId: actor.userWorkspaceId,
        applicationId: null,
      });

    return withWorkspaceAuthContext(memberAuthContext, () =>
      this.sendMessage({
        ...args,
        actor: { ...actor, applicationId: application.id },
        callerAuthContext: memberAuthContext,
      }),
    );
  }

  private async sendMessage({
    actor,
    callerAuthContext,
    target,
    message,
    addressing,
    assistant,
    execution,
  }: InboxMemberMessageSendArguments): Promise<InboxMemberMessageResult> {
    const threadAccess = {
      workspaceId: actor.workspaceId,
      workspaceMemberId: actor.workspaceMemberId,
      threadId: target.threadId,
    };
    const isInboxEnabled = await this.featureFlagService.isFeatureEnabled(
      FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      actor.workspaceId,
    );
    const preparedMessage =
      await this.memberMessagePartsService.prepareMemberMessage({
        workspaceId: actor.workspaceId,
        message,
      });
    const quotedMessageRecipient =
      !assistant.isMentioned && isDefined(message.quotedMessageId)
        ? await this.inboxService.getQuotedMessageRecipient({
            ...threadAccess,
            messageId: message.quotedMessageId,
          })
        : null;
    const isAssistantMentioned =
      assistant.isMentioned || quotedMessageRecipient === 'assistant';

    const shouldValidateRecipients =
      !assistant.isInitiallyIncluded &&
      !isAssistantMentioned &&
      !isDefined(target.channelId) &&
      (isNonEmptyArray(addressing.initialRecipientWorkspaceMemberIds) ||
        isNonEmptyArray(addressing.mentionedWorkspaceMemberIds));
    const createdThread = await this.chatThreadService.createThreadIfMissing({
      ...threadAccess,
      isAssistantMentioned,
      isInitialAssistantParticipant: assistant.isInitiallyIncluded,
      mentionedWorkspaceMemberIds: addressing.mentionedWorkspaceMemberIds,
      recipientWorkspaceMemberIds:
        addressing.initialRecipientWorkspaceMemberIds,
      channelId: target.channelId ?? undefined,
      callerAuthContext,
      shouldApplyAssistantParticipation: false,
      shouldValidateRecipients,
      isReplyRequested: assistant.isReplyRequested,
    });

    const storedMessage = isDefined(message.id)
      ? await this.inboxService.findMemberMessage({
          ...threadAccess,
          messageId: message.id,
        })
      : null;
    const isInitialMessage = !(await this.inboxService.hasMessages({
      workspaceId: actor.workspaceId,
      threadId: target.threadId,
      excludedMessage: storedMessage ?? undefined,
    }));
    const writableThread =
      await this.chatThreadService.getWritableThread(threadAccess);
    const isDirectMessage =
      writableThread.conversationType ===
      InboxThreadConversationType.DIRECT_MESSAGE;
    const messageAddressing = { ...addressing };

    if (isDirectMessage) {
      if (
        !isInboxDirectMessageAddressedWithinPair({
          thread: writableThread,
          senderWorkspaceMemberId: actor.workspaceMemberId,
          addressedWorkspaceMemberIds: [
            ...addressing.mentionedWorkspaceMemberIds,
            ...addressing.initialRecipientWorkspaceMemberIds,
          ],
        })
      ) {
        return throwInboxThreadNotFound();
      }

      if (isDefined(target.channelId)) {
        throw new AiException(
          doNotTranslate('Direct messages do not support channels'),
          AiExceptionCode.INVALID_AGENT_INPUT,
        );
      }

      messageAddressing.initialRecipientWorkspaceMemberIds = [
        writableThread.directMessageFirstWorkspaceMemberId,
        writableThread.directMessageSecondWorkspaceMemberId,
      ]
        .filter(isDefined)
        .filter((memberId) => memberId !== actor.workspaceMemberId);
    }

    const thread =
      isInitialMessage && !isUndefined(target.channelId)
        ? await this.chatThreadService.moveOwnThreadToChannel({
            ...threadAccess,
            thread: writableThread,
            channelId: target.channelId,
            callerAuthContext,
          })
        : writableThread;

    const participation =
      createdThread?.participation ??
      (await this.assistantParticipationService.resolveAssistantParticipation({
        workspaceId: actor.workspaceId,
        workspaceMemberId: actor.workspaceMemberId,
        thread,
        isInitialMessage,
        isAssistantMentioned,
        isInitialAssistantParticipant: assistant.isInitiallyIncluded,
        mentionedWorkspaceMemberIds:
          messageAddressing.mentionedWorkspaceMemberIds,
        recipientWorkspaceMemberIds:
          messageAddressing.initialRecipientWorkspaceMemberIds,
        isReplyRequested: assistant.isReplyRequested,
      }));
    const assistantReplyPolicyArgs = {
      actor,
      thread,
      participation,
      isInboxEnabled,
      isDirectMessage,
      ...messageAddressing,
      isReplyToTeammate: quotedMessageRecipient === 'teammate',
      text: message.text,
    };

    if (isDefined(storedMessage)) {
      return this.memberMessageReplayService.replayStoredMessage({
        ...assistantReplyPolicyArgs,
        storedMessage,
        execution,
        addressing: {
          ...messageAddressing,
          initialRecipientWorkspaceMemberIds:
            (isInboxEnabled && isInitialMessage) || isDirectMessage
              ? messageAddressing.initialRecipientWorkspaceMemberIds
              : [],
        },
      });
    }

    const shouldGenerateAssistantReply =
      await this.replyPolicyService.shouldGenerateAssistantReply(
        assistantReplyPolicyArgs,
      );

    if (shouldGenerateAssistantReply) {
      await this.turnPreflightService.getWorkspaceReadyForAgentTurnOrThrow({
        workspaceId: actor.workspaceId,
        userWorkspaceId: actor.userWorkspaceId,
        modelId: execution.modelId,
      });
    }

    if (isDefined(thread.deletedAt) && isDirectMessage) {
      await this.chatThreadService.restoreDirectMessageThread({
        workspaceId: actor.workspaceId,
        thread,
      });
    } else if (isDefined(thread.deletedAt)) {
      await this.chatThreadService.restoreThread(threadAccess);
    }

    const interruptedStreamError =
      await this.streamRecoveryService.reapDeadStream({
        thread,
        workspaceId: actor.workspaceId,
      });

    if (isDefined(interruptedStreamError)) {
      thread.activeStreamId = null;
    }

    const memberMessageWriteInput = {
      actor,
      thread,
      message: preparedMessage,
      addressing:
        isInboxEnabled || isDirectMessage ? messageAddressing : undefined,
      participation,
    };
    let result: InboxMemberMessageResult;

    if (shouldGenerateAssistantReply) {
      result = await this.sendMessageWithAssistantReply({
        ...memberMessageWriteInput,
        execution,
      });
    } else {
      const persistedMessage =
        await this.memberMessageWriterService.writeMemberMessage({
          ...memberMessageWriteInput,
          placement: InboxMemberMessagePlacement.COMPLETED,
        });

      result = {
        messageId: persistedMessage.id,
        isQueued: false,
        delivery: persistedMessage.delivery,
      };
    }

    if (!isInboxEnabled && !isDirectMessage) {
      result.delivery = await this.inboxDeliveryService.deliverMessageToInboxes(
        {
          ...threadAccess,
          messageId: result.messageId,
          mentionedWorkspaceMemberIds: addressing.mentionedWorkspaceMemberIds,
          initialRecipientWorkspaceMemberIds: [],
        },
      );
    }

    return result;
  }

  private async sendMessageWithAssistantReply({
    actor,
    thread,
    message,
    addressing,
    participation,
    execution,
  }: Pick<InboxMemberMessageSendArguments, 'actor' | 'execution'> & {
    message: InboxPreparedMemberMessage;
    addressing?: InboxMemberMessageSendArguments['addressing'];
    thread: InboxThreadWorkspaceEntity;
    participation?: Pick<
      InboxAssistantParticipation,
      'isAssistantParticipant' | 'isInitialMessage'
    >;
  }): Promise<InboxMemberMessageResult> {
    const threadAccess = {
      workspaceId: actor.workspaceId,
      threadId: thread.id,
    };
    const [conversationWait, hasQueuedBacklog] = await Promise.all([
      this.runSuspensionService.findConversationWait({
        ...threadAccess,
        thread,
      }),
      this.chatMessageQueueService.hasQueuedMessages(threadAccess),
    ]);

    if (conversationWait.hasPostedCall) {
      throw new AiException(
        'The conversation is waiting on an answer; answer it before sending a message',
        AiExceptionCode.THREAD_AWAITING_ANSWER,
      );
    }

    if (isDefined(conversationWait.pendingQuestionMessageId)) {
      await this.threadLifecycleService.closePendingQuestion({
        ...threadAccess,
        messageId: conversationWait.pendingQuestionMessageId,
        activeStreamId: null,
        turnStatus: AgentTurnStatus.COMPLETED,
      });
    }

    const memberMessageWriteInput = {
      actor,
      thread,
      message,
      addressing,
      participation,
    };
    const startedAssistantReply =
      hasQueuedBacklog || isDefined(conversationWait.suspendedRun)
        ? null
        : await this.streamClaimService.claimAndStartStream({
            ...threadAccess,
            modelId: execution.modelId,
            startStream: async (streamId) => {
              const persistedMessage =
                await this.memberMessageWriterService.writeMemberMessage({
                  ...memberMessageWriteInput,
                  placement: InboxMemberMessagePlacement.RUNNING,
                });

              assertIsDefinedOrThrow(persistedMessage.turnId);

              await this.chatStreamingService.enqueueStreamJob({
                ...actor,
                ...threadAccess,
                ...execution,
                streamId,
                turnId: persistedMessage.turnId,
                messageId: persistedMessage.id,
              });

              return {
                messageId: persistedMessage.id,
                isQueued: false,
                streamId,
                turnId: persistedMessage.turnId,
                delivery: persistedMessage.delivery,
              };
            },
          });

    if (isDefined(startedAssistantReply)) {
      return startedAssistantReply;
    }

    const queuedMemberMessage = await this.queueMemberMessage({
      ...memberMessageWriteInput,
      resumedRunWakeUpId: conversationWait.suspendedRun?.id,
    });

    return {
      messageId: queuedMemberMessage.id,
      isQueued: true,
      delivery: queuedMemberMessage.delivery,
    };
  }

  // A message can be saved without its turn having started, so finding one starts it again
  async resumeMemberMessage({
    actor: { workspaceId, workspaceMemberId },
    threadId,
    messageId,
  }: {
    actor: InboxMemberMessageActor;
    threadId: string;
    messageId: string;
  }): Promise<boolean> {
    const memberMessage = await this.inboxService.findMemberMessage({
      workspaceId,
      workspaceMemberId,
      threadId,
      messageId,
    });

    if (!isDefined(memberMessage)) {
      return false;
    }

    await this.chatStreamingService.flushNextQueuedMessage({
      workspaceId,
      threadId,
    });

    return true;
  }

  // Starts a turn once the conversation is free, unless it resumes the paused run named
  async queueMemberMessage({
    resumedRunWakeUpId,
    ...memberMessageWriteInput
  }: Omit<
    Parameters<InboxMemberMessageWriterService['writeMemberMessage']>[0],
    'placement'
  > & { resumedRunWakeUpId?: string }) {
    const threadAccess = {
      workspaceId: memberMessageWriteInput.actor.workspaceId,
      threadId: memberMessageWriteInput.thread.id,
    };
    const queuedMemberMessage =
      await this.memberMessageWriterService.writeMemberMessage({
        ...memberMessageWriteInput,
        placement: InboxMemberMessagePlacement.QUEUED,
      });

    if (isDefined(resumedRunWakeUpId)) {
      await this.runSuspensionService.scheduleContinuation({
        ...threadAccess,
        wakeUpId: resumedRunWakeUpId,
        outcome: { type: 'MESSAGE_RECEIVED' },
      });
    } else {
      await this.chatStreamingService.flushNextQueuedMessage(threadAccess);
    }

    await this.eventPublisherService.publish({
      ...threadAccess,
      event: { type: 'queue-updated' },
    });

    return queuedMemberMessage;
  }
}
