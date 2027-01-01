import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { CopyInboxChannelRolesToRolePermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-79/2-79-workspace-command-1798648428255-copy-inbox-channel-roles-to-role-permission-flags.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [CopyInboxChannelRolesToRolePermissionFlagsCommand],
})
export class V2_79_UpgradeVersionCommandModule {}
