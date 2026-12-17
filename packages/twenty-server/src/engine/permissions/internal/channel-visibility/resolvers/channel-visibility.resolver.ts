import { UseFilters, UseGuards } from '@nestjs/common';
import { Query } from '@nestjs/graphql';

import { MetadataResolver } from 'src/engine/api/graphql/graphql-config/decorators/metadata-resolver.decorator';
import { AuthGraphqlApiExceptionFilter } from 'src/engine/core-modules/auth/filters/auth-graphql-api-exception.filter';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { AccessPolicyGuard } from 'src/engine/guards/access-policy.guard';
import { ROLES_BYPASSING_CHANNEL_VISIBILITY_ACCESS_POLICY } from 'src/engine/permissions/internal/channel-visibility/constants/roles-bypassing-channel-visibility-access-policy.constant';
import { RolesBypassingChannelVisibilityDTO } from 'src/engine/permissions/internal/channel-visibility/dtos/roles-bypassing-channel-visibility.dto';
import { ChannelVisibilityBypassService } from 'src/engine/permissions/internal/channel-visibility/services/channel-visibility-bypass.service';

@MetadataResolver()
@UseFilters(AuthGraphqlApiExceptionFilter)
export class ChannelVisibilityResolver {
  constructor(
    private readonly channelVisibilityBypassService: ChannelVisibilityBypassService,
  ) {}

  @Query(() => RolesBypassingChannelVisibilityDTO)
  @UseGuards(
    AccessPolicyGuard(ROLES_BYPASSING_CHANNEL_VISIBILITY_ACCESS_POLICY),
  )
  async rolesBypassingChannelVisibility(
    @AuthWorkspace() workspace: WorkspaceEntity,
  ): Promise<RolesBypassingChannelVisibilityDTO> {
    return this.channelVisibilityBypassService.findRolesBypassingChannelVisibility(
      workspace.id,
    );
  }
}
