import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { FillMissingRunIdentitiesCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798200000000-fill-missing-run-identities.command';
import { ConvertAvatarFieldsToIconCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798539155098-convert-avatar-fields-to-icon.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationRunnerModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/workspace-migration-runner.module';

@Module({
  imports: [
    ApplicationModule,
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationRunnerModule,
  ],
  providers: [FillMissingRunIdentitiesCommand, ConvertAvatarFieldsToIconCommand],
})
export class V2_77_UpgradeVersionCommandModule {}
