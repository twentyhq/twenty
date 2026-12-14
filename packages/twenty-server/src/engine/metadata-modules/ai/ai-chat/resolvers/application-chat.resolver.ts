import { UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { randomUUID } from 'crypto';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { BillingGraphqlApiExceptionFilter } from 'src/engine/core-modules/billing/filters/billing-graphql-api-exception.filter';
import { UsageLimitGraphqlApiExceptionFilter } from 'src/engine/core-modules/usage-limit/filters/usage-limit-graphql-api-exception.filter';
import { UserWorkspaceAuthContextService } from 'src/engine/core-modules/user-workspace/services/user-workspace-auth-context.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthApplication } from 'src/engine/decorators/auth/auth-application.decorator';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { AgentChatThreadDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/agent-chat-thread.dto';
import { AgentChatMemberMessageSenderService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-member-message-sender.service';
import { AgentChatThreadService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread.service';
import { tagAiChatStreamScope } from 'src/engine/metadata-modules/ai/ai-chat/utils/tag-ai-chat-stream-scope.util';
import { AiGraphqlApiExceptionInterceptor } from 'src/engine/metadata-modules/ai/interceptors/ai-graphql-api-exception.interceptor';

@UseGuards(
  AccessPolicyGuard({
    authPrincipals: {
      userSession: false,
      apiKey: false,
      oauthClient: false,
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
@MetadataResolver()
export class ApplicationChatResolver {
  constructor(
    private readonly memberMessageSenderService: AgentChatMemberMessageSenderService,
    private readonly threadService: AgentChatThreadService,
    private readonly userWorkspaceAuthContextService: UserWorkspaceAuthContextService,
  ) {}

  @Mutation(() => AgentChatThreadDTO)
  async startApplicationChat(
    @Args('text') text: string,
    @Args('modelId', { type: () => String, nullable: true })
    modelId: string | undefined,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthApplication() application: FlatApplication,
  ) {
    const threadAccess = {
      workspaceId: workspace.id,
      workspaceMemberId,
      threadId: randomUUID(),
    };
    const memberAuthContext =
      await this.userWorkspaceAuthContextService.resolveWorkspaceMember({
        workspaceId: workspace.id,
        workspaceMemberId,
        applicationId: null,
      });

    return withWorkspaceAuthContext(memberAuthContext, async () => {
      const result = await this.memberMessageSenderService.sendMemberMessage({
        actor: {
          workspaceId: workspace.id,
          workspaceMemberId,
          userWorkspaceId,
          applicationId: application.id,
        },
        callerAuthContext: memberAuthContext,
        target: { threadId: threadAccess.threadId },
        message: { text },
        addressing: {
          mentionedWorkspaceMemberIds: [],
          initialRecipientWorkspaceMemberIds: [],
        },
        assistant: {
          isMentioned: false,
          isInitiallyIncluded: true,
          isReplyRequested: true,
        },
        execution: { modelId, browsingContext: null },
      });

      if (isDefined(result.streamId) && isDefined(result.turnId)) {
        tagAiChatStreamScope({
          streamId: result.streamId,
          turnId: result.turnId,
          threadId: threadAccess.threadId,
          workspaceId: workspace.id,
        });
      }

      return this.threadService.getWritableThread(threadAccess);
    });
  }
}
