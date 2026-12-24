import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { isUserAuthContext } from 'src/engine/core-modules/auth/guards/is-user-auth-context.guard';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { Injectable, Logger } from '@nestjs/common';
import { type ActorMetadata, type AvatarMetadata } from 'twenty-shared/types';

import {
  InboxThreadConversationType,
  ExtendedUIMessage,
} from 'twenty-shared/ai';
import {
  isDefined,
  isNonEmptyArray,
  isNonEmptyString,
} from 'twenty-shared/utils';
import { In, IsNull, Not, Or } from 'typeorm';

import { isBuiltInAssistantMessage } from 'src/engine/metadata-modules/ai/ai-history/utils/is-built-in-assistant-message.util';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';

import { InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { buildActorMetadataFromAuthContext } from 'src/engine/core-modules/actor/utils/build-actor-metadata-from-auth-context.util';
import { AgentTurnWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/agent-turn.workspace-entity';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { InboxThreadRecordEventService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-record-event.service';
import { filterPartsOfTurnActedByOthers } from 'src/engine/metadata-modules/ai/ai-history/utils/filter-parts-of-turn-acted-by-others.util';
import { resolveMessageSenderApplicationId } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-message-sender-application-id.util';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { AgentTitleGenerationService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-title-generation.service';
import { type AgentHistoryTransactionScope } from 'src/engine/metadata-modules/ai/ai-history/types/agent-history-transaction-scope.type';
import { isAgentTurnOpenedByOtherMember } from 'src/engine/metadata-modules/ai/ai-history/utils/is-agent-turn-opened-by-other-member.util';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';

type AddMessageArgs = {
  threadId: string;
  uiMessage: Omit<ExtendedUIMessage, 'id'>;
  turnStatus?: AgentTurnStatus;
  id?: string;
  workspaceId: string;
  workspaceMemberId?: string;
  applicationId?: string;
};

@Injectable()
export class InboxService {
  private readonly logger = new Logger(InboxService.name);

  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    @InjectAgentHistoryRepository('agentTurn')
    private readonly turnRepository: AgentHistoryRepository<AgentTurnWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxMessage')
    private readonly messageRepository: AgentHistoryRepository<InboxMessageWorkspaceEntity>,
    private readonly titleGenerationService: AgentTitleGenerationService,
    private readonly sharingService: InboxSharingService,
    private readonly threadRecordEventService: InboxThreadRecordEventService,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly threadService: InboxThreadService,
  ) {}

  private getMessageSenderValues({
    workspaceId,
    workspaceMemberId,
    applicationId,
  }: {
    workspaceId: string;
    workspaceMemberId?: string;
    applicationId?: string;
  }) {
    return {
      senderWorkspaceMemberId: workspaceMemberId ?? null,
      senderApplicationId: resolveMessageSenderApplicationId({
        workspaceId,
        workspaceMemberId,
        applicationId,
      }),
    };
  }

  private getMessageSenderActor({
    workspaceId,
    workspaceMemberId,
  }: {
    workspaceId: string;
    workspaceMemberId?: string;
  }): ActorMetadata | undefined {
    const context = workspaceAuthContextStorage.getStore();

    return isDefined(context) &&
      isUserAuthContext(context) &&
      context.workspace.id === workspaceId &&
      context.workspaceMemberId === workspaceMemberId
      ? buildActorMetadataFromAuthContext(context)
      : undefined;
  }

  // A message opening its own turn runs the agent unless the caller says nothing will
  async addMessage({
    threadId,
    uiMessage,
    turnStatus = AgentTurnStatus.RUNNING,
    id,
    workspaceId,
    workspaceMemberId,
    applicationId,
    scope,
  }: AddMessageArgs & { scope?: AgentHistoryTransactionScope }) {
    const turnId = await this.conversationWriterService.insertTurn({
      workspaceId,
      threadId,
      agentId: null,
      status: turnStatus,
      createdBy: this.getMessageSenderActor({ workspaceId, workspaceMemberId }),
      scope,
    });

    const senderValues = this.getMessageSenderValues({
      workspaceId,
      workspaceMemberId,
      applicationId,
    });
    const processedAt = new Date();

    const savedMessageId = await this.conversationWriterService.insertMessage({
      workspaceId,
      id,
      threadId,
      turnId,
      role: uiMessage.role as InboxMessageRole,
      agentId: null,
      ...senderValues,
      processedAt,
      parts: uiMessage.parts ?? [],
      scope,
    });

    return {
      id: savedMessageId,
      threadId,
      turnId,
      role: uiMessage.role as InboxMessageRole,
      agentId: null,
      processedAt: processedAt.toISOString(),
      ...senderValues,
    };
  }

  async addAnswerTurn({
    threadId,
    workspaceId,
    workspaceMemberId,
    applicationId,
  }: {
    threadId: string;
    workspaceId: string;
    workspaceMemberId: string;
    applicationId: string | null;
  }): Promise<string> {
    const actor = this.getMessageSenderActor({
      workspaceId,
      workspaceMemberId,
    });

    return this.conversationWriterService.insertTurn({
      workspaceId,
      threadId,
      agentId: null,
      status: AgentTurnStatus.RUNNING,
      createdBy:
        isDefined(actor) && isDefined(applicationId)
          ? { ...actor, context: { ...actor.context, applicationId } }
          : actor,
    });
  }

  // the contexts are the thread owner's, so the turns of other participants run without them
  async getThreadContexts({
    threadId,
    workspaceMemberId,
    workspaceId,
  }: {
    threadId: string;
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<string[]> {
    const thread = await this.threadRepository.findOne(workspaceId, {
      where: { id: threadId },
      select: ['id', 'workspaceMemberId'],
    });

    if (thread?.workspaceMemberId !== workspaceMemberId) {
      return [];
    }

    const contextMessages = await this.messageRepository.find(workspaceId, {
      where: { threadId, role: InboxMessageRole.SYSTEM },
      order: { createdAt: 'ASC', id: 'ASC' },
      relations: ['parts'],
    });

    return contextMessages.flatMap(({ parts }) => {
      const context = (parts ?? [])
        .sort((first, second) => first.orderIndex - second.orderIndex)
        .flatMap(({ textContent }) =>
          isNonEmptyString(textContent) ? [textContent] : [],
        )
        .join('\n\n');

      return isNonEmptyString(context) ? [context] : [];
    });
  }

  // an earlier attempt that never got an answer left only its context, which would repeat
  async replaceOpeningTurn({
    threadId,
    workspaceId,
    context,
  }: {
    threadId: string;
    workspaceId: string;
    context: string;
  }): Promise<string> {
    // only the contexts and their turns go, so a message queued meanwhile stays
    const earlierContexts = await this.messageRepository.find(workspaceId, {
      where: { threadId, role: InboxMessageRole.SYSTEM },
      select: ['id', 'turnId'],
    });

    const earlierTurnIds = earlierContexts.flatMap(({ turnId }) =>
      isDefined(turnId) ? [turnId] : [],
    );

    return this.conversationWriterService.runInTransaction({
      workspaceId,
      threadId,
      work: async (scope) => {
        if (isNonEmptyArray(earlierContexts)) {
          await scope.delete({
            name: 'inboxMessage',
            where: {
              id: In(earlierContexts.map(({ id }) => id)),
              threadId,
            },
          });
        }

        if (isNonEmptyArray(earlierTurnIds)) {
          await scope.delete({
            name: 'agentTurn',
            where: { id: In(earlierTurnIds), threadId },
          });
        }

        return this.conversationWriterService.insertAgentOpenedTurn({
          workspaceId,
          threadId,
          context,
          scope,
        });
      },
    });
  }

  async hasMessages({
    threadId,
    workspaceId,
    excludedMessage,
  }: {
    threadId: string;
    workspaceId: string;
    excludedMessage?: Pick<InboxMessageWorkspaceEntity, 'id' | 'turnId'>;
  }): Promise<boolean> {
    return this.messageRepository.existsBy(workspaceId, {
      threadId,
      role: Not(InboxMessageRole.SYSTEM),
      ...(isDefined(excludedMessage) ? { id: Not(excludedMessage.id) } : {}),
      ...(isDefined(excludedMessage?.turnId)
        ? { turnId: Or(IsNull(), Not(excludedMessage.turnId)) }
        : {}),
    });
  }

  async findMemberMessage({
    messageId,
    threadId,
    workspaceMemberId,
    workspaceId,
  }: {
    messageId: string;
    threadId: string;
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<InboxMessageWorkspaceEntity | null> {
    return this.messageRepository.findOne(workspaceId, {
      where: {
        id: messageId,
        threadId,
        role: InboxMessageRole.USER,
        senderWorkspaceMemberId: workspaceMemberId,
      },
    });
  }

  async getQuotedMessageRecipient({
    messageId,
    threadId,
    workspaceId,
    workspaceMemberId,
  }: {
    messageId: string;
    threadId: string;
    workspaceId: string;
    workspaceMemberId: string;
  }): Promise<'assistant' | 'teammate' | null> {
    const message = await this.messageRepository.findOne(workspaceId, {
      where: { id: messageId, threadId },
    });

    if (
      message?.role === InboxMessageRole.USER &&
      isDefined(message.senderWorkspaceMemberId) &&
      message.senderWorkspaceMemberId !== workspaceMemberId &&
      !isDefined(message.senderApplicationId)
    ) {
      return 'teammate';
    }

    if (
      message?.role !== InboxMessageRole.ASSISTANT ||
      !isDefined(message.turnId)
    ) {
      return null;
    }

    const turn = await this.turnRepository.findOne(workspaceId, {
      where: { id: message.turnId, threadId },
    });

    return isBuiltInAssistantMessage({ message, turn }) ? 'assistant' : null;
  }

  async deleteAssistantMessagesForTurn({
    threadId,
    turnId,
    workspaceId,
  }: {
    threadId: string;
    turnId: string;
    workspaceId: string;
  }): Promise<void> {
    await this.conversationWriterService.runInTransaction({
      workspaceId,
      threadId,
      work: (scope) =>
        scope.delete({
          name: 'inboxMessage',
          where: { threadId, turnId, role: InboxMessageRole.ASSISTANT },
        }),
    });
  }

  async getMessagesForThread({
    threadId,
    workspaceMemberId,
    workspaceId,
  }: {
    threadId: string;
    workspaceMemberId: string;
    workspaceId: string;
  }) {
    await this.sharingService.getReadableThread({
      threadId,
      workspaceMemberId,
      workspaceId,
    });

    return this.getMessagesVisibleTo({
      threadId,
      workspaceMemberId,
      workspaceId,
    });
  }

  async getMessagesVisibleTo({
    threadId,
    workspaceMemberId,
    applicationId,
    workspaceId,
  }: {
    threadId: string;
    workspaceMemberId: string | undefined;
    applicationId?: string;
    workspaceId: string;
  }) {
    // contexts are given to the model, never shown
    const [messages, turns] = await Promise.all([
      this.messageRepository.find(workspaceId, {
        where: {
          threadId,
          role: Not(InboxMessageRole.SYSTEM),
        },
        order: {
          processedAt: { order: 'ASC', nulls: 'NULLS LAST' },
          parts: { orderIndex: 'ASC' },
        },
        relations: ['parts', 'parts.file'],
      }),
      this.turnRepository.find(workspaceId, { where: { threadId } }),
    ]);
    const turnsById = new Map(turns.map((turn) => [turn.id, turn]));

    // their message and attachments are theirs to show; only the reply ran under their permissions
    return messages.map((message) => {
      const turn = isDefined(message.turnId)
        ? turnsById.get(message.turnId)
        : undefined;
      const messageWithAuthor = {
        ...message,
        isBuiltInAssistant: isBuiltInAssistantMessage({ message, turn }),
      };

      // the opener is stamped on the turn, so a run resumed in a new turn after a pause is still theirs
      if (
        !isDefined(turn) ||
        message.role === InboxMessageRole.USER ||
        !isAgentTurnOpenedByOtherMember({
          createdBy: turn.createdBy,
          workspaceMemberId,
          applicationId,
        })
      ) {
        return messageWithAuthor;
      }

      return {
        ...messageWithAuthor,
        parts: filterPartsOfTurnActedByOthers(message.parts ?? []),
      };
    });
  }

  async notifyThreadUsageUpdated({
    threadBefore,
    workspaceMemberId,
    workspaceId,
  }: {
    threadBefore: InboxThreadWorkspaceEntity;
    workspaceMemberId: string;
    workspaceId: string;
  }): Promise<void> {
    const threadId = threadBefore.id;
    const thread = await this.threadService.getWritableThread({
      threadId,
      workspaceMemberId,
      workspaceId,
    });

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore,
      threadAfter: thread,
    });
  }

  async generateTitleIfNeeded({
    threadId,
    messageContent,
    workspaceId,
    userWorkspaceId,
  }: {
    threadId: string;
    messageContent: string;
    workspaceId: string;
    userWorkspaceId: string;
  }): Promise<string | null> {
    const thread = await this.threadRepository.findOne(workspaceId, {
      where: { id: threadId },
    });

    if (
      !isDefined(thread) ||
      isNonEmptyString(thread.title) ||
      !isNonEmptyString(messageContent) ||
      thread.conversationType === InboxThreadConversationType.DIRECT_MESSAGE
    ) {
      return null;
    }

    const { title, avatar } =
      await this.titleGenerationService.generateThreadTitleAndAvatar(
        messageContent,
        workspaceId,
        userWorkspaceId,
      );

    await this.threadRepository.update(
      workspaceId,
      { id: threadId },
      { title },
    );

    if (isDefined(avatar)) {
      await this.setAvatarOfThreadWithoutAvatar({
        threadId,
        avatar,
        workspaceId,
      });
    }

    await this.threadRecordEventService.emitThreadUpdated({
      workspaceId,
      threadBefore: thread,
    });

    return title;
  }

  private async setAvatarOfThreadWithoutAvatar({
    threadId,
    avatar,
    workspaceId,
  }: {
    threadId: string;
    avatar: AvatarMetadata;
    workspaceId: string;
  }): Promise<void> {
    try {
      await this.threadRepository.update(
        workspaceId,
        {
          id: threadId,
          avatar: { iconName: IsNull(), emoji: IsNull(), files: IsNull() },
        },
        { avatar },
      );
    } catch (error) {
      this.logger.warn(
        `Could not set the generated avatar of inbox thread ${threadId} in workspace ${workspaceId}: ${formatErrorWithCause(error)}`,
      );
    }
  }
}
