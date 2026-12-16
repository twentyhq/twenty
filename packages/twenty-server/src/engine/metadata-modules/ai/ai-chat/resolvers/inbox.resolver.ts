import { InboxDirectMessageIdentityService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-direct-message-identity.service';
import { InboxMemberMessageSenderService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-member-message-sender.service';
import { InboxQueueService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-queue.service';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { InboxThreadLifecycleService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-lifecycle.service';
import { InboxSharingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-sharing.service';
import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation, Query } from '@nestjs/graphql';

import GraphQLJSON from 'graphql-type-json';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { LegacyInboxThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/legacy/legacy-inbox-thread.dto';
import { type BrowsingContextType } from 'src/engine/metadata-modules/ai/ai-agent/types/browsing-context.type';
import { InboxThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-thread.dto';
import { FileAttachmentInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/file-attachment.input';
import { AiSystemPromptPreviewDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/ai-system-prompt-preview.dto';
import { SendChatMessageResultDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/send-chat-message-result.dto';
import { InboxEventPublisherService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-event-publisher.service';
import { InboxStreamingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-streaming.service';
import { InboxTurnPreflightService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-turn-preflight.service';
import { InboxThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread.service';
import { type InboxThreadAccessArgs } from 'src/engine/metadata-modules/ai/ai-chat/types/inbox-thread-access-args.type';
import { SystemPromptBuilderService } from 'src/engine/metadata-modules/ai/ai-chat/services/system-prompt-builder.service';
import { getAgentInboxCallerAuthContextOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-inbox-caller-auth-context-or-throw.util';
import { tagAiChatStreamScope } from 'src/engine/metadata-modules/ai/ai-chat/utils/tag-ai-chat-stream-scope.util';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { BillingGraphqlApiExceptionFilter } from 'src/engine/core-modules/billing/filters/billing-graphql-api-exception.filter';
import { UsageLimitGraphqlApiExceptionFilter } from 'src/engine/core-modules/usage-limit/filters/usage-limit-graphql-api-exception.filter';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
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
      application: { withUser: true, withoutUser: false },
    },
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(
  UsageLimitGraphqlApiExceptionFilter,
  BillingGraphqlApiExceptionFilter,
  AuthGraphqlApiExceptionFilter,
)
@MetadataResolver(() => InboxThreadDTO)
export class InboxResolver {
  constructor(
    private readonly inboxQueueService: InboxQueueService,
    private readonly threadService: InboxThreadService,
    private readonly sharingService: InboxSharingService,
    private readonly inboxStreamingService: InboxStreamingService,
    private readonly eventPublisherService: InboxEventPublisherService,
    private readonly systemPromptBuilderService: SystemPromptBuilderService,
    private readonly turnPreflightService: InboxTurnPreflightService,
    private readonly threadLifecycleService: InboxThreadLifecycleService,
    private readonly memberMessageSenderService: InboxMemberMessageSenderService,
    private readonly directMessageIdentityService: InboxDirectMessageIdentityService,
  ) {}

  @Query(() => InboxThreadDTO)
  async inboxConversation(
    @Args('id', { type: () => UUIDScalarType }) id: string,

    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ) {
    return this.sharingService.getReadableThread({
      threadId: id,
      workspaceMemberId,
      workspaceId,
    });
  }

  @Mutation(() => UUIDScalarType)
  async openDirectMessage(
    @Args('workspaceMemberId', { type: () => UUIDScalarType })
    peerWorkspaceMemberId: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<string> {
    return this.directMessageIdentityService.open({
      workspaceId,
      firstWorkspaceMemberId: workspaceMemberId,
      secondWorkspaceMemberId: peerWorkspaceMemberId,
    });
  }

  @Mutation(() => InboxThreadDTO)
  async createInboxConversation(
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('channelId', { type: () => UUIDScalarType, nullable: true })
    channelId?: string | null,
  ) {
    return this.createConversation({
      workspaceMemberId,
      workspaceId: workspace.id,
      channelId,
    });
  }

  @Mutation(() => SendChatMessageResultDTO)
  async sendChatMessage(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @Args('text') text: string,
    @Args('messageId', { type: () => UUIDScalarType }) messageId: string,
    @Args('browsingContext', { type: () => GraphQLJSON, nullable: true })
    browsingContext: BrowsingContextType | null,
    @Args('modelId', { type: () => String, nullable: true })
    modelId: string | undefined,
    @Args('fileAttachments', {
      type: () => [FileAttachmentInput],
      nullable: true,
    })
    fileAttachments: FileAttachmentInput[] | null,
    @Args('mentionedWorkspaceMemberIds', {
      type: () => [UUIDScalarType],
      nullable: true,
    })
    mentionedWorkspaceMemberIds: string[] | null,
    // First message only: null files the chat in no channel, omitted keeps its channel
    @Args('channelId', { type: () => UUIDScalarType, nullable: true })
    channelId: string | null | undefined,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('shouldAssistantReply', { type: () => Boolean, nullable: true })
    shouldAssistantReply?: boolean | null,
    @Args('isAssistantParticipant', { type: () => Boolean, nullable: true })
    isAssistantParticipant?: boolean | null,
    @Args('isAssistantMentioned', { type: () => Boolean, nullable: true })
    isAssistantMentioned?: boolean | null,
    @Args('recipientWorkspaceMemberIds', {
      type: () => [UUIDScalarType],
      nullable: true,
    })
    recipientWorkspaceMemberIds?: string[] | null,
    @Args('quotedMessageId', { type: () => UUIDScalarType, nullable: true })
    quotedMessageId?: string | null,
  ): Promise<SendChatMessageResultDTO> {
    const result = await this.memberMessageSenderService.sendMemberMessage({
      actor: { workspaceId: workspace.id, workspaceMemberId, userWorkspaceId },
      callerAuthContext: getAgentInboxCallerAuthContextOrThrow(),
      target: { threadId, channelId },
      message: {
        id: messageId,
        text,
        attachments: fileAttachments ?? undefined,
        quotedMessageId: quotedMessageId ?? undefined,
      },
      addressing: {
        mentionedWorkspaceMemberIds: mentionedWorkspaceMemberIds ?? [],
        initialRecipientWorkspaceMemberIds: recipientWorkspaceMemberIds ?? [],
      },
      assistant: {
        isMentioned: isAssistantMentioned ?? false,
        isInitiallyIncluded: isAssistantParticipant ?? true,
        isReplyRequested: shouldAssistantReply ?? true,
      },
      execution: { modelId, browsingContext: browsingContext ?? null },
    });

    if (isDefined(result.streamId) && isDefined(result.turnId)) {
      tagAiChatStreamScope({
        streamId: result.streamId,
        turnId: result.turnId,
        threadId,
        workspaceId: workspace.id,
      });
    }

    return {
      messageId: result.messageId,
      queued: result.isQueued,
      streamId: result.streamId,
      mentionedParticipantWorkspaceMemberIds:
        result.delivery.deliveredMentionWorkspaceMemberIds,
      recipientParticipantWorkspaceMemberIds:
        result.delivery.deliveredRecipientWorkspaceMemberIds,
    };
  }

  @Mutation(() => SendChatMessageResultDTO)
  async retryChatMessage(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @Args('modelId', { type: () => String, nullable: true })
    modelId: string | undefined,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<SendChatMessageResultDTO> {
    await this.turnPreflightService.assertCanStartChatTurn({
      threadId,
      modelId,
      userWorkspaceId,
      workspaceMemberId,
      workspace,
    });

    const result = await this.inboxStreamingService.retryLastFailedTurn({
      threadId,
      userWorkspaceId,
      workspaceMemberId,
      workspace,
      modelId,
    });

    tagAiChatStreamScope({
      streamId: result.streamId,
      turnId: result.turnId,
      threadId,
      workspaceId: workspace.id,
    });

    return {
      messageId: result.messageId,
      queued: false,
      streamId: result.streamId,
    };
  }

  @Mutation(() => Boolean)
  async stopInboxStream(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,

    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    return this.stopStream({ threadId, workspaceMemberId, workspaceId });
  }

  @Mutation(() => Boolean)
  async deleteQueuedChatMessage(
    @Args('messageId', { type: () => UUIDScalarType }) messageId: string,

    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<boolean> {
    const message = await this.inboxQueueService.findQueuedMessage({
      messageId,
      workspaceId: workspace.id,
    });

    if (!isDefined(message)) {
      throw new AiException(
        'Queued message not found',
        AiExceptionCode.MESSAGE_NOT_FOUND,
      );
    }

    await this.threadService.getWritableThread({
      threadId: message.threadId,
      workspaceMemberId,
      workspaceId: workspace.id,
    });
    const deleted = await this.inboxQueueService.deleteQueuedMessage({
      messageId,
      workspaceId: workspace.id,
    });

    if (deleted) {
      await this.eventPublisherService.publish({
        threadId: message.threadId,
        workspaceId: workspace.id,
        event: { type: 'queue-updated' },
      });
    }

    return deleted;
  }

  @Query(() => AiSystemPromptPreviewDTO)
  async getAiSystemPromptPreview(
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ) {
    return this.systemPromptBuilderService.buildPreview({
      workspaceId: workspace.id,
      userWorkspaceId,
      workspaceInstructions: workspace.aiAdditionalInstructions ?? undefined,
      assistantProfile: workspace.aiChatAssistantProfile,
    });
  }

  @Query(() => LegacyInboxThreadDTO, {
    deprecationReason: 'Use inboxConversation instead.',
  })
  chatThread(
    @Args('id', { type: () => UUIDScalarType }) id: string,

    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
  ) {
    return this.sharingService.getReadableThread({
      threadId: id,
      workspaceMemberId,
      workspaceId: workspace.id,
    });
  }

  @Mutation(() => LegacyInboxThreadDTO, {
    deprecationReason: 'Use createInboxConversation instead.',
  })
  createChatThread(
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @Args('channelId', { type: () => UUIDScalarType, nullable: true })
    channelId?: string | null,
  ) {
    return this.createConversation({
      workspaceMemberId,
      workspaceId: workspace.id,
      channelId,
    });
  }

  @Mutation(() => Boolean, {
    deprecationReason: 'Use stopInboxStream instead.',
  })
  stopAgentChatStream(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,

    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    return this.stopStream({ threadId, workspaceMemberId, workspaceId });
  }

  private async createConversation({
    channelId,
    ...member
  }: Pick<InboxThreadAccessArgs, 'workspaceMemberId' | 'workspaceId'> & {
    channelId?: string | null;
  }) {
    return this.threadService.createThread({
      ...member,
      channelId: channelId ?? undefined,
      callerAuthContext: getAgentInboxCallerAuthContextOrThrow(),
    });
  }

  private async stopStream(access: InboxThreadAccessArgs): Promise<boolean> {
    const thread = await this.threadService.getWritableThread(access);

    await this.threadLifecycleService.stopStreamIfAny({
      workspaceId: access.workspaceId,
      thread,
    });

    return true;
  }
}
