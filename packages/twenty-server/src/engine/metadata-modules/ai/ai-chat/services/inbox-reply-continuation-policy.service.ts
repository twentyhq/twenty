import { Injectable, Logger } from '@nestjs/common';

import { AuthException } from 'src/engine/core-modules/auth/auth.exception';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxAssistantPolicyService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-assistant-policy.service';
import { formatErrorWithCause } from 'src/utils/format-error-with-cause.util';
import { resolveInboxMessageWorkspaceMemberIdOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/resolve-inbox-message-workspace-member-id-or-throw.util';
import { InboxMessageRole } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-role.enum';
import { InboxMessageStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/inbox-message-status.enum';
import { AgentTurnStatus } from 'src/engine/metadata-modules/ai/ai-history/enums/agent-turn-status.enum';
import { type AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentConversationWriterService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-conversation-writer.service';
import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { type InboxMessageWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-message.workspace-entity';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

@Injectable()
export class InboxReplyContinuationPolicyService {
  private readonly logger = new Logger(
    InboxReplyContinuationPolicyService.name,
  );

  constructor(
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
    @InjectAgentHistoryRepository('inboxMessage')
    private readonly messageRepository: AgentHistoryRepository<InboxMessageWorkspaceEntity>,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
    private readonly assistantPolicyService: InboxAssistantPolicyService,
    private readonly conversationWriterService: AgentConversationWriterService,
    private readonly eventPublisherService: InboxEventPublisherService,
  ) {}

  async findAllowedQueuedMessageIds({
    workspaceId,
    threadId,
  }: {
    workspaceId: string;
    threadId: string;
  }): Promise<string[]> {
    const [thread, queuedMessages] = await Promise.all([
      this.threadRepository.findOneOrFail(workspaceId, {
        where: { id: threadId },
        select: [
          'id',
          'conversationType',
          'channelId',
          'workspaceMemberId',
          'writerWorkspaceMemberIds',
        ],
      }),
      this.messageRepository.find(workspaceId, {
        where: {
          threadId,
          role: InboxMessageRole.USER,
          status: InboxMessageStatus.QUEUED,
        },
        order: { createdAt: 'ASC', id: 'ASC' },
      }),
    ]);
    const isReplyStillAllowed =
      await this.assistantPolicyService.isDecidedReplyStillAllowed({
        workspaceId,
        thread,
      });
    const allowedMessageIds: string[] = [];
    let hasCancelledMessage = false;

    for (const message of queuedMessages) {
      const isExecutionAllowed =
        isReplyStillAllowed &&
        (await this.isSenderAvailable({
          workspaceId,
          message,
          ownerWorkspaceMemberId: thread.workspaceMemberId,
        }));

      if (isExecutionAllowed) {
        allowedMessageIds.push(message.id);

        continue;
      }

      const isCancelled = await this.cancelQueuedReply({
        workspaceId,
        threadId,
        messageId: message.id,
      });

      hasCancelledMessage = isCancelled || hasCancelledMessage;
    }

    if (hasCancelledMessage) {
      await this.eventPublisherService
        .publish({
          workspaceId,
          threadId,
          event: { type: 'queue-updated' },
        })
        .catch((error: unknown) =>
          this.logger.warn(
            `Could not publish workspace-policy queue-updated event for workspace ${workspaceId}, thread ${threadId}: ${formatErrorWithCause(error)}`,
          ),
        );
    }

    return allowedMessageIds;
  }

  private async isSenderAvailable({
    workspaceId,
    message,
    ownerWorkspaceMemberId,
  }: {
    workspaceId: string;
    message: Pick<
      InboxMessageWorkspaceEntity,
      'senderWorkspaceMemberId' | 'senderApplicationId'
    >;
    ownerWorkspaceMemberId: string | null;
  }): Promise<boolean> {
    try {
      const workspaceMemberId = resolveInboxMessageWorkspaceMemberIdOrThrow({
        message,
        ownerWorkspaceMemberId,
      });

      await this.userWorkspaceAuthContextService.resolveWorkspaceMember({
        workspaceId,
        workspaceMemberId,
        applicationId: message.senderApplicationId,
      });

      return true;
    } catch (error) {
      const isUnavailableMessage =
        error instanceof AiException &&
        (error.code === AiExceptionCode.RUN_AS_WORKSPACE_MEMBER_NOT_FOUND ||
          error.code === AiExceptionCode.MESSAGE_NOT_FOUND);

      if (error instanceof AuthException || isUnavailableMessage) {
        return false;
      }

      throw error;
    }
  }

  private async cancelQueuedReply({
    workspaceId,
    threadId,
    messageId,
  }: {
    workspaceId: string;
    threadId: string;
    messageId: string;
  }): Promise<boolean> {
    return this.conversationWriterService.runInTransaction({
      workspaceId,
      threadId,
      work: async (scope) => {
        const turnId = await this.conversationWriterService.insertTurn({
          workspaceId,
          threadId,
          agentId: null,
          status: AgentTurnStatus.CANCELLED,
          scope,
        });
        const updatedMessageCount = await scope.update({
          name: 'inboxMessage',
          where: { id: messageId, threadId, status: InboxMessageStatus.QUEUED },
          values: {
            status: InboxMessageStatus.SENT,
            processedAt: new Date().toISOString(),
            turnId,
          },
        });

        if (updatedMessageCount === 0) {
          await scope.delete({ name: 'agentTurn', where: { id: turnId } });

          return false;
        }

        return true;
      },
    });
  }
}
