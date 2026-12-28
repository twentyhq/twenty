import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { PermissionFlagType } from 'twenty-shared/constants';
import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';
import { Args, Mutation, Query } from '@nestjs/graphql';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { ConversationSubscriptionDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/conversation-subscription.dto';
import { fromFlatTriggerToConversationSubscriptionDto } from 'src/engine/metadata-modules/ai/ai-chat/utils/from-flat-trigger-to-conversation-subscription-dto.util';
import { getAgentInboxCallerAuthContextOrThrow } from 'src/engine/metadata-modules/ai/ai-chat/utils/get-agent-inbox-caller-auth-context-or-throw.util';
import { ConversationTriggerService } from 'src/engine/metadata-modules/trigger/services/conversation-trigger.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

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
@MetadataResolver(() => ConversationSubscriptionDTO)
export class ConversationSubscriptionResolver {
  constructor(
    private readonly conversationTriggerService: ConversationTriggerService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  @Query(() => [ConversationSubscriptionDTO])
  async chatSubscriptions(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<ConversationSubscriptionDTO[]> {
    const flatTriggers =
      await this.conversationTriggerService.findOwnConversationTriggers({
        workspaceId,
        inboxThreadId: threadId,
        userWorkspaceId,
      });

    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    return flatTriggers.map((flatTrigger) =>
      fromFlatTriggerToConversationSubscriptionDto({
        flatTrigger,
        flatObjectMetadataMaps,
      }),
    );
  }

  @Mutation(() => Boolean)
  async deleteChatSubscription(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @Args('id', { type: () => UUIDScalarType }) id: string,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
  ): Promise<boolean> {
    return this.conversationTriggerService.deleteOwnConversationTrigger({
      triggerId: id,
      workspaceId,
      inboxThreadId: threadId,
      userWorkspaceId,
      authContext: getAgentInboxCallerAuthContextOrThrow(),
    });
  }
}
