import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { LegacyInboxMessageReactionSummaryDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/legacy/legacy-inbox-message-reaction-summary.dto';
import { InboxMessageReactionSummaryDTO } from 'src/engine/metadata-modules/ai/ai-agent-execution/dtos/inbox-message-reaction-summary.dto';
import { InboxMessageReactionService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-message-reaction.service';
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
      application: { withUser: true, withoutUser: false },
    },
    requiredPermissionFlags: [PermissionFlagType.AI],
  }),
)
@UseInterceptors(AiGraphqlApiExceptionInterceptor)
@UseFilters(AuthGraphqlApiExceptionFilter)
@MetadataResolver(() => InboxMessageReactionSummaryDTO)
export class InboxMessageReactionResolver {
  constructor(
    private readonly messageReactionService: InboxMessageReactionService,
  ) {}

  @Mutation(() => [InboxMessageReactionSummaryDTO])
  async addInboxMessageReaction(
    @Args('messageId', { type: () => UUIDScalarType }) messageId: string,
    @Args('emoji', { type: () => String }) emoji: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxMessageReactionSummaryDTO[]> {
    return this.messageReactionService.addReaction({
      messageId,
      emoji,
      workspaceMemberId,
      workspaceId,
    });
  }

  @Mutation(() => [InboxMessageReactionSummaryDTO])
  async removeInboxMessageReaction(
    @Args('messageId', { type: () => UUIDScalarType }) messageId: string,
    @Args('emoji', { type: () => String }) emoji: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<InboxMessageReactionSummaryDTO[]> {
    return this.messageReactionService.removeReaction({
      messageId,
      emoji,
      workspaceMemberId,
      workspaceId,
    });
  }

  @Mutation(() => [LegacyInboxMessageReactionSummaryDTO], {
    deprecationReason: 'Use addInboxMessageReaction instead.',
  })
  addAgentChatMessageReaction(
    @Args('messageId', { type: () => UUIDScalarType }) messageId: string,
    @Args('emoji', { type: () => String }) emoji: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LegacyInboxMessageReactionSummaryDTO[]> {
    return this.messageReactionService.addReaction({
      messageId,
      emoji,
      workspaceMemberId,
      workspaceId,
    });
  }

  @Mutation(() => [LegacyInboxMessageReactionSummaryDTO], {
    deprecationReason: 'Use removeInboxMessageReaction instead.',
  })
  removeAgentChatMessageReaction(
    @Args('messageId', { type: () => UUIDScalarType }) messageId: string,
    @Args('emoji', { type: () => String }) emoji: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<LegacyInboxMessageReactionSummaryDTO[]> {
    return this.messageReactionService.removeReaction({
      messageId,
      emoji,
      workspaceMemberId,
      workspaceId,
    });
  }
}
