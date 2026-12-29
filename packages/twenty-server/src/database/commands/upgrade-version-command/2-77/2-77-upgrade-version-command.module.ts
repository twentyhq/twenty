import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { FillMissingRunIdentitiesCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798200000000-fill-missing-run-identities.command';
import { HideInboxThreadLastMessageSenderViewFieldsCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798537010777-hide-inbox-thread-last-message-sender-view-fields.command';
import { ConvertAvatarFieldsToIconCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-workspace-command-1798551244478-convert-avatar-fields-to-icon.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationRunnerModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/workspace-migration-runner.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
    WorkspaceMigrationRunnerModule,
  ],
  providers: [
    FillMissingRunIdentitiesCommand,
    HideInboxThreadLastMessageSenderViewFieldsCommand,
    ConvertAvatarFieldsToIconCommand,
  ],
})
export class V2_77_UpgradeVersionCommandModule {}
