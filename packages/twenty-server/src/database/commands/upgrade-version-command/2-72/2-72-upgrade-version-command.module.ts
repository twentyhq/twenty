import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { SyncCallStandardObjectsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796727238881-sync-call-standard-objects.command';
import { RemoveGoToPrefixFromCommandMenuItemLabelsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796733558000-remove-go-to-prefix-from-command-menu-item-labels.command';
import { WeightSearchVectorLabelIdentifierCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796750294463-weight-search-vector-label-identifier.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
import { WorkspaceMigrationRunnerModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/workspace-migration-runner.module';

@Module({
  imports: [
    ApplicationModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
    WorkspaceMigrationRunnerModule,
  ],
  providers: [
    SyncCallStandardObjectsCommand,
    RemoveGoToPrefixFromCommandMenuItemLabelsCommand,
    WeightSearchVectorLabelIdentifierCommand,
  ],
})
export class V2_72_UpgradeVersionCommandModule {}
