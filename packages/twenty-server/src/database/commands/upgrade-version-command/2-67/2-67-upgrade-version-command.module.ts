import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { RemoveRowLevelPermissionsFromApplicationRequestedRolesCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796204518874-remove-row-level-permissions-from-application-requested-roles.command';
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
  providers: [RemoveRowLevelPermissionsFromApplicationRequestedRolesCommand],
})
export class V2_67_UpgradeVersionCommandModule {}
