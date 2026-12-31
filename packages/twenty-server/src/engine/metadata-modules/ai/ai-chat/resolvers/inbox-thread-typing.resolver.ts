import { UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation } from '@nestjs/graphql';

import { PermissionFlagType } from 'twenty-shared/constants';
import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { UUIDScalarType } from 'src/engine/api/graphql/workspace-schema-builder/graphql-types/scalars';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspaceMemberId } from 'src/engine/decorators/auth/auth-workspace-member-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';
import { WatchInboxThreadTypingInput } from 'src/engine/metadata-modules/ai/ai-chat/dtos/watch-inbox-thread-typing.input';
import { InboxThreadTypingService } from 'src/engine/metadata-modules/ai/ai-chat/services/inbox-thread-typing.service';

const WATCH_INBOX_THREAD_TYPING_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: true,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.AI],
  requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
};

const REPORT_INBOX_THREAD_TYPING_ACCESS_POLICY: AccessPolicy = {
  authPrincipals: {
    userSession: {
      standard: true,
      impersonated: false,
      playground: false,
      workspaceAgnostic: false,
    },
    apiKey: false,
    oauthClient: false,
    application: false,
  },
  requiredPermissionFlags: [PermissionFlagType.AI],
  requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
};

@UsePipes(ResolverValidationPipe)
@MetadataResolver()
export class InboxThreadTypingResolver {
  constructor(
    private readonly inboxThreadTypingService: InboxThreadTypingService,
  ) {}

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(WATCH_INBOX_THREAD_TYPING_ACCESS_POLICY))
  async watchInboxThreadTyping(
    @Args('input') { eventStreamId, threadIds }: WatchInboxThreadTypingInput,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
  ): Promise<boolean> {
    await this.inboxThreadTypingService.watch({
      workspaceId: workspace.id,
      userWorkspaceId,
      workspaceMemberId,
      eventStreamId,
      threadIds,
    });

    return true;
  }

  @Mutation(() => Boolean)
  @UseGuards(AccessPolicyGuard(REPORT_INBOX_THREAD_TYPING_ACCESS_POLICY))
  async reportInboxThreadTyping(
    @Args('threadId', { type: () => UUIDScalarType }) threadId: string,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthWorkspaceMemberId() workspaceMemberId: string,
  ): Promise<boolean> {
    await this.inboxThreadTypingService.report({
      workspaceId: workspace.id,
      workspaceMemberId,
      threadId,
    });

    return true;
  }
}
