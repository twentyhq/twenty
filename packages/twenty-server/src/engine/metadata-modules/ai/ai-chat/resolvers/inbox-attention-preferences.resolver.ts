import { UseGuards, UsePipes } from '@nestjs/common';
import { Args, Mutation, Parent, ResolveField } from '@nestjs/graphql';

import { FeatureFlagKey } from 'twenty-shared/types';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { ResolverValidationPipe } from 'src/engine/core-modules/graphql/pipes/resolver-validation.pipe';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { UserWorkspaceService } from 'src/engine/core-modules/user-workspace/user-workspace.service';
import { type WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthUserWorkspaceId } from 'src/engine/decorators/auth/auth-user-workspace-id.decorator';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';
import { InboxAttentionPreferencesDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/inbox-attention-preferences.dto';
import { SetInboxAttentionPreferencesInputDTO } from 'src/engine/metadata-modules/ai/ai-chat/dtos/set-inbox-attention-preferences.input';
import { buildInboxPreferenceScope } from 'src/engine/metadata-modules/ai/ai-chat/utils/build-inbox-preference-scope.util';
import { fromInboxAttentionPreferencesToDTO } from 'src/engine/metadata-modules/ai/ai-chat/utils/from-inbox-attention-preferences-to-dto.util';

@MetadataResolver(() => UserWorkspaceEntity)
export class InboxAttentionPreferencesResolver {
  constructor(private readonly userWorkspaceService: UserWorkspaceService) {}

  @ResolveField(() => InboxAttentionPreferencesDTO)
  @UseGuards(NoPermissionGuard)
  inboxAttentionPreferences(
    @Parent() userWorkspace: UserWorkspaceEntity,
  ): InboxAttentionPreferencesDTO {
    return fromInboxAttentionPreferencesToDTO(
      this.userWorkspaceService.getInboxAttentionPreferences(userWorkspace),
    );
  }

  @Mutation(() => UserWorkspaceEntity)
  @UsePipes(ResolverValidationPipe)
  @UseGuards(
    AccessPolicyGuard({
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
      requiredPermissionFlags: [],
      requiredFeatureFlags: [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED],
    }),
  )
  async setInboxAttentionPreferences(
    @Args('input') { preferences }: SetInboxAttentionPreferencesInputDTO,
    @AuthWorkspace() workspace: WorkspaceEntity,
    @AuthUserWorkspaceId() userWorkspaceId: string,
  ): Promise<UserWorkspaceEntity> {
    return this.userWorkspaceService.setInboxAttentionPreferences({
      workspaceId: workspace.id,
      userWorkspaceId,
      memberPreferences: buildInboxPreferenceScope(preferences),
    });
  }
}
