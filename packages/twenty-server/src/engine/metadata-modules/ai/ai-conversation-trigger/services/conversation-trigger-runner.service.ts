import { Injectable, Logger } from '@nestjs/common';

import { type ConversationTriggerTargetSettings } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v5 } from 'uuid';

import { buildSystemAuthContext } from 'src/engine/core-modules/auth/utils/build-system-auth-context.util';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { MemberSuspendedException } from 'src/engine/core-modules/user-workspace/member-suspended.exception';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { InboxActorService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-actor.service';
import { InboxMemberMessageSenderService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-sender.service';
import { type InboxAuthorizedConversation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-authorized-conversation.type';
import { CONVERSATION_TRIGGER_MESSAGE_ID_NAMESPACE } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/constants/conversation-trigger-message-id-namespace.constant';
import { CONVERSATION_TRIGGER_RUN_LIMITS } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/constants/conversation-trigger-limits.constant';
import { type ConversationTriggerPayload } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/types/conversation-trigger-payload.type';
import { type RunConversationTriggerJobData } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/types/run-conversation-trigger-job-data.type';
import { buildAgentTriggerPromptDetails } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-prompt-details.util';
import { buildConversationTriggerMessageParts } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/utils/build-conversation-trigger-message-parts.util';
import { isConversationAccessLostError } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/utils/is-conversation-access-lost-error.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { isFlatTriggerExpired } from 'src/engine/metadata-modules/flat-trigger/utils/is-flat-trigger-expired.util';
import { ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class ConversationTriggerRunnerService {
  private readonly logger = new Logger(ConversationTriggerRunnerService.name);

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly inboxActorService: InboxActorService,
    private readonly memberMessageSenderService: InboxMemberMessageSenderService,
    private readonly conversationTriggerService: ConversationTriggerService,
    private readonly throttlerService: ThrottlerService,
  ) {}

  async run({
    workspaceId,
    triggerUniversalIdentifier,
    ...occurrence
  }: RunConversationTriggerJobData): Promise<void> {
    const { flatTriggerMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatTriggerMaps'],
    );
    const flatTrigger =
      flatTriggerMaps.byUniversalIdentifier[triggerUniversalIdentifier];

    if (!isDefined(flatTrigger) || !isDefined(flatTrigger.inboxThreadId)) {
      return;
    }

    if (isFlatTriggerExpired(flatTrigger)) {
      await this.deleteTrigger(flatTrigger);

      return;
    }

    const conversation =
      await this.findWritableConversationOrDeleteTrigger(flatTrigger);

    if (!isDefined(conversation)) {
      return;
    }

    const isPosted = await this.postMessage({
      flatTrigger,
      conversation,
      occurrence,
    });

    if (isPosted && flatTrigger.type === 'ONCE') {
      await this.deleteTrigger(flatTrigger);
    }
  }

  private async findWritableConversationOrDeleteTrigger(
    flatTrigger: FlatTrigger,
  ): Promise<InboxAuthorizedConversation | null> {
    const {
      workspaceId,
      universalIdentifier,
      inboxThreadId,
      createdByUserWorkspaceId,
      targetSettings,
    } = flatTrigger;

    if (!isDefined(inboxThreadId) || !isDefined(createdByUserWorkspaceId)) {
      await this.deleteTrigger(flatTrigger);

      return null;
    }

    const { applicationId } =
      targetSettings as ConversationTriggerTargetSettings;

    try {
      return await this.inboxActorService.resolveAuthorizedConversation({
        workspaceId,
        threadId: inboxThreadId,
        sender: { userWorkspaceId: createdByUserWorkspaceId, applicationId },
      });
    } catch (error) {
      if (error instanceof MemberSuspendedException) {
        return null;
      }

      if (!isConversationAccessLostError(error)) {
        throw error;
      }

      this.logger.log(
        `Removing trigger ${universalIdentifier} in workspace ${workspaceId}: its member can no longer write in conversation ${inboxThreadId}`,
      );
      await this.deleteTrigger(flatTrigger);

      return null;
    }
  }

  // Refused past the limit: a trigger that fires once is tried again on the next tick
  private async postMessage({
    flatTrigger: { workspaceId, universalIdentifier, targetSettings },
    conversation: { authContext, thread },
    occurrence: {
      occurredAt,
      occurrenceId = occurredAt,
      recordEventPayload,
      appEventOccurrence,
    },
  }: {
    flatTrigger: FlatTrigger;
    conversation: InboxAuthorizedConversation;
    occurrence: Pick<
      RunConversationTriggerJobData,
      | 'occurredAt'
      | 'occurrenceId'
      | 'recordEventPayload'
      | 'appEventOccurrence'
    >;
  }): Promise<boolean> {
    const { instructions, applicationId } =
      targetSettings as ConversationTriggerTargetSettings;
    const actor = {
      workspaceId,
      workspaceMemberId: authContext.workspaceMemberId,
      userWorkspaceId: authContext.userWorkspaceId,
      ...(isDefined(applicationId) ? { applicationId } : {}),
    };
    const messageId = v5(
      `${universalIdentifier}:${occurrenceId}`,
      CONVERSATION_TRIGGER_MESSAGE_ID_NAMESPACE,
    );

    if (
      await this.memberMessageSenderService.resumeMemberMessage({
        actor,
        threadId: thread.id,
        messageId,
      })
    ) {
      return true;
    }

    const grantedRunCount = await this.throttlerService.tokenBucketConsumeUpTo(
      `conversation-trigger:${workspaceId}:${thread.id}`,
      1,
      CONVERSATION_TRIGGER_RUN_LIMITS.MAX_RUNS_PER_CONVERSATION_PER_WINDOW,
      CONVERSATION_TRIGGER_RUN_LIMITS.WINDOW_MS,
    );

    if (grantedRunCount === 0) {
      this.logger.warn(
        `Run limit reached for conversation ${thread.id} in workspace ${workspaceId}: trigger ${universalIdentifier} did not post`,
      );

      return false;
    }

    const payload: ConversationTriggerPayload =
      recordEventPayload ??
      (isDefined(appEventOccurrence)
        ? { type: 'APP_EVENT', occurrence: appEventOccurrence }
        : { type: 'CRON', firedAt: occurredAt });
    const { flatObjectMetadataMaps, flatFieldMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
        'flatFieldMetadataMaps',
      ]);

    await this.memberMessageSenderService.queueMemberMessage({
      actor,
      thread,
      message: {
        id: messageId,
        text: instructions,
        parts: buildConversationTriggerMessageParts({
          instructions,
          occurredAt,
          payload,
          promptDetails: buildAgentTriggerPromptDetails({
            agentId: null,
            instructions,
            payload,
            flatObjectMetadataMaps,
            flatFieldMetadataMaps,
          }),
        }),
      },
    });

    return true;
  }

  private async deleteTrigger(flatTrigger: FlatTrigger): Promise<void> {
    await this.conversationTriggerService.deleteConversationTriggers({
      workspaceId: flatTrigger.workspaceId,
      flatTriggers: [flatTrigger],
      authContext: buildSystemAuthContext({
        workspace: { id: flatTrigger.workspaceId } as FlatWorkspace,
      }),
    });
  }
}
