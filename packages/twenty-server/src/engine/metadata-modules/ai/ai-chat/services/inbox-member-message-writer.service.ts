import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InboxMemberMessagePlacement } from 'src/engine/metadata-modules/ai/ai-chat/enums/inbox-member-message-placement.enum';
import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { InboxThreadConversationType } from 'twenty-shared/ai';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { InboxAssistantParticipationService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-participation.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxDeliveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-delivery.service';
import { InboxThreadParticipantService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-participant.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { InboxThreadLastMessageTextService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-last-message-text.service';
import { type InboxAssistantParticipation } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-participation.type';
import { type InboxAssistantReplyContext } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-assistant-reply-context.type';
import { type InboxDeliveryResult } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-delivery-result.type';
import { type InboxMemberMessageActor } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-member-message-actor.type';
import { type InboxPreparedMemberMessage } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-prepared-member-message.type';
import { type InboxMessageAddressing } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-message-addressing.type';
import { buildInboxAssistantReplyProviderMetadata } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-assistant-reply-provider-metadata.util';
import { resolveMessageSenderApplicationId } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-message-sender-application-id.util';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { InboxMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-status.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { mapUIMessagePartsToDBParts } from 'src/engine/metadata-modules/ai/ai-history/utils/map-ui-message-parts-to-db-parts.util';

@Injectable()
export class InboxMemberMessageWriterService {
  constructor(
    private readonly inboxService: InboxService,
    private readonly chatThreadService: InboxThreadService,
    private readonly threadParticipantService: InboxThreadParticipantService,
    private readonly assistantParticipationService: InboxAssistantParticipationService,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly inboxDeliveryService: InboxDeliveryService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly inboxThreadLastMessageTextService: InboxThreadLastMessageTextService,
    private readonly sharingService: InboxSharingService,
  ) {}

  async writeMemberMessage({
    actor,
    thread,
    message,
    placement,
    participation,
    addressing,
    assistantReplyContext,
  }: {
    actor: InboxMemberMessageActor;
    thread: InboxThreadWorkspaceEntity;
    message: InboxPreparedMemberMessage;
    placement: InboxMemberMessagePlacement;
    participation?: Pick<
      InboxAssistantParticipation,
      'isAssistantParticipant' | 'isInitialMessage'
    >;
    addressing?: InboxMessageAddressing;
    assistantReplyContext?: InboxAssistantReplyContext;
  }) {
    const threadAccess = {
      workspaceId: actor.workspaceId,
      workspaceMemberId: actor.workspaceMemberId,
      threadId: thread.id,
    };
    const messagePartsWithReplyContext = message.parts.map(
      (messagePart, partIndex) => {
        if (partIndex !== 0 || messagePart.type !== 'text') {
          return messagePart;
        }

        return {
          ...messagePart,
          providerMetadata: buildInboxAssistantReplyProviderMetadata(
            assistantReplyContext,
          ),
        };
      },
    );
    const lastMessageText =
      await this.inboxThreadLastMessageTextService.toPlainText({
        workspaceId: actor.workspaceId,
        markdown: message.text,
      });

    if (isNonEmptyArray(actor.limits)) {
      await this.sharingService.assertHasMessageSenderLimitsOrThrow(
        actor.workspaceId,
      );
    }

    const persistedMessage =
      await this.conversationWriterService.runInTransaction({
        workspaceId: actor.workspaceId,
        threadId: thread.id,
        work: async (transactionScope) => {
          await this.threadParticipantService.resolveMentionInTransaction({
            ...threadAccess,
            scope: transactionScope,
          });

          if (isDefined(participation)) {
            await this.assistantParticipationService.persistAssistantParticipation(
              {
                workspaceId: actor.workspaceId,
                thread,
                participation,
                scope: transactionScope,
              },
            );
          }

          if (placement !== InboxMemberMessagePlacement.QUEUED) {
            return this.inboxService.addMessage({
              ...actor,
              threadId: thread.id,
              id: message.id,
              uiMessage: {
                role: InboxMessageRole.USER,
                parts: messagePartsWithReplyContext,
              },
              turnStatus:
                placement === InboxMemberMessagePlacement.RUNNING
                  ? AgentTurnStatus.RUNNING
                  : AgentTurnStatus.COMPLETED,
              scope: transactionScope,
            });
          }

          const queuedMemberMessage = {
            id: message.id ?? randomUUID(),
            threadId: thread.id,
            turnId: null,
            role: InboxMessageRole.USER,
            agentId: null,
            status: InboxMessageStatus.QUEUED,
            senderWorkspaceMemberId: actor.workspaceMemberId,
            senderApplicationId: resolveMessageSenderApplicationId(actor),
            ...(isNonEmptyArray(actor.limits)
              ? { senderLimits: actor.limits }
              : {}),
          };

          await transactionScope.insert({
            name: 'inboxMessage',
            values: queuedMemberMessage,
          });
          await transactionScope.insert({
            name: 'inboxMessagePart',
            values: mapUIMessagePartsToDBParts(
              messagePartsWithReplyContext,
              queuedMemberMessage.id,
            ),
          });

          return queuedMemberMessage;
        },
      });
    let delivery: InboxDeliveryResult = {
      deliveredMentionWorkspaceMemberIds: [],
      deliveredRecipientWorkspaceMemberIds: [],
    };

    if (isDefined(participation) && isDefined(addressing)) {
      const shouldDeliverToInitialRecipients =
        participation.isInitialMessage ||
        thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE;

      delivery = await this.inboxDeliveryService.deliverMessageToInboxes({
        ...threadAccess,
        messageId: persistedMessage.id,
        mentionedWorkspaceMemberIds: addressing.mentionedWorkspaceMemberIds,
        initialRecipientWorkspaceMemberIds: shouldDeliverToInitialRecipients
          ? addressing.initialRecipientWorkspaceMemberIds
          : [],
      });
    }

    if (placement !== InboxMemberMessagePlacement.QUEUED) {
      await this.eventPublisherService.publish({
        workspaceId: actor.workspaceId,
        threadId: thread.id,
        event: {
          type:
            placement === InboxMemberMessagePlacement.RUNNING
              ? 'message-persisted'
              : 'message-added',
          messageId: persistedMessage.id,
        },
      });
    }

    await this.chatThreadService.notifyThreadActivityUpdated({
      ...threadAccess,
      text: lastMessageText,
    });

    return { ...persistedMessage, delivery };
  }
}
