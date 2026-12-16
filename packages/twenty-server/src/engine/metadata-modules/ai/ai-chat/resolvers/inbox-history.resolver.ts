import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Query } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { LegacyInboxMessageDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message.dto';
import { InboxMessageDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message.dto';
import { InboxConversationInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-conversation.input';
import { ChatStreamCatchupChunksDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/chat-stream-catchup-chunks.dto';
import { InboxConversationAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-conversation-access.service';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxMessageReactionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-message-reaction.service';
import { InboxStreamRecoveryService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-stream-recovery.service';
import { InboxService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox.service';
import { AgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/agent-history-repository';
import { InjectAgentHistoryRepository } from 'src/engine/metadata-modules/ai/ai-history/repositories/inject-agent-history-repository.decorator';
import { AgentTurnRecorderService } from 'src/engine/metadata-modules/ai/ai-history/services/agent-turn-recorder.service';
import { InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: {
        standard: true,
        impersonated: true,
        playground: true,
        workspaceAgnostic: false,
      },
      apiKey: false,
      oauthClient: { withUser: true, withoutUser: false },
      application: true,
    },
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver()
export class InboxHistoryResolver {
  constructor(
    private readonly inboxService: InboxService,
    private readonly conversationAccessService: InboxConversationAccessService,
    private readonly streamRecoveryService: InboxStreamRecoveryService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly turnRecorderService: AgentTurnRecorderService,
    private readonly messageReactionService: InboxMessageReactionService,
    @InjectAgentHistoryRepository('inboxThread')
    private readonly threadRepository: AgentHistoryRepository<InboxThreadWorkspaceEntity>,
  ) {}

  @Query(() => [InboxMessageDTO])
  inboxConversationMessages(
    @Args() conversation: InboxConversationInput,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthApplication({ allowUndefined: true })
    callerApplication: FlatApplication | undefined,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ) {
    return this.getConversationMessages({
      conversation,
      workspace,
      callerApplication,
      workspaceMemberId,
    });
  }

  @Query(() => ChatStreamCatchupChunksDTO)
  async chatStreamCatchupChunks(
    @Args() conversation: InboxConversationInput,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthApplication({ allowUndefined: true })
    callerApplication: FlatApplication | undefined,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ) {
    const workspaceId = workspace.id;
    const threadId =
      await this.conversationAccessService.resolveReadableThreadIdOrThrow({
        workspace,
        callerApplication,
        workspaceMemberId,
        conversation,
      });
    // an application's conversation has no thread until its first run starts
    const thread = await this.threadRepository.findOne(workspaceId, {
      where: { id: threadId },
      select: ['id', 'activeStreamId'],
    });

    if (isDefined(thread)) {
      await this.streamRecoveryService.reapDeadStream({ thread, workspaceId });
    }

    const { chunks, maxSeq } =
      await this.eventPublisherService.getAccumulatedChunks(threadId);

    const turnError = await this.turnRecorderService.findLatestTurnError({
      workspaceId,
      threadId,
    });

    return {
      chunks: await this.conversationAccessService.getVisibleCatchupChunks({
        workspaceId,
        threadId,
        workspaceMemberId,
        applicationId: callerApplication?.id,
        chunks,
      }),
      maxSeq,
      error: isDefined(turnError)
        ? { code: turnError.code, message: turnError.message }
        : null,
    };
  }

  @Query(() => [LegacyInboxMessageDTO], {
    deprecationReason: 'Use inboxConversationMessages instead.',
  })
  chatMessages(
    @Args() conversation: InboxConversationInput,
    @AuthWorkspace() workspace: FlatWorkspace,
    @AuthApplication({ allowUndefined: true })
    callerApplication: FlatApplication | undefined,
    @AuthWorkspaceMemberId() workspaceMemberId: string | undefined,
  ) {
    return this.getConversationMessages({
      conversation,
      workspace,
      callerApplication,
      workspaceMemberId,
    });
  }

  private async getConversationMessages({
    conversation,
    workspace,
    callerApplication,
    workspaceMemberId,
  }: Parameters<
    InboxConversationAccessService['resolveReadableThreadIdOrThrow']
  >[0]) {
    const workspaceId = workspace.id;
    const threadId =
      await this.conversationAccessService.resolveReadableThreadIdOrThrow({
        workspace,
        callerApplication,
        workspaceMemberId,
        conversation,
      });
    const messages = await this.inboxService.getMessagesVisibleTo({
      threadId,
      workspaceMemberId,
      applicationId: callerApplication?.id,
      workspaceId,
    });
    const reactionsByMessageId =
      await this.messageReactionService.findReactionsByMessageId({
        workspaceId,
        messageIds: messages.map(({ id }) => id),
      });

    return messages.map((message) => ({
      ...message,
      reactions: reactionsByMessageId.get(message.id) ?? [],
    }));
  }
}
