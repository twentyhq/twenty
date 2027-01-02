import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { UpdateEditLayoutCommandPermissionsCommand } from 'src/database/commands/upgrade-version-command/2-79/2-79-workspace-command-1798727100000-update-edit-layout-command-permissions.command';
import { ReplaceLayoutsPermissionFlagCommand } from 'src/database/commands/upgrade-version-command/2-79/2-79-workspace-command-1798727160000-replace-layouts-permission-flag.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    UpdateEditLayoutCommandPermissionsCommand,
    ReplaceLayoutsPermissionFlagCommand,
  ],
})
export class V2_79_UpgradeVersionCommandModule {}
