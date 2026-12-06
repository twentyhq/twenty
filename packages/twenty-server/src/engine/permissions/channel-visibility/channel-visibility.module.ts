import { Module } from '@nestjs/common';

import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { ChannelVisibilityResolver } from 'src/engine/permissions/channel-visibility/resolvers/channel-visibility.resolver';
import { ChannelVisibilityBypassService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-bypass.service';
import { ChannelVisibilityRoleWideAccessRevokeService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-role-wide-access-revoke.service';
import { ChannelVisibilityRuleSyncService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync.service';
import { WorkspaceMemberIndividualRoleSyncModule } from 'src/engine/permissions/workspace-member-individual-role/workspace-member-individual-role-sync.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceMemberIndividualRoleSyncModule,
    WorkspaceMigrationModule,
    ApplicationModule,
  ],
  providers: [
    ChannelVisibilityRuleSyncService,
    ChannelVisibilityBypassService,
    ChannelVisibilityResolver,
    ChannelVisibilityRoleWideAccessRevokeService,
  ],
  exports: [
    ChannelVisibilityRoleWideAccessRevokeService,
    ChannelVisibilityRuleSyncService,
  ],
})
export class ChannelVisibilityModule {}
