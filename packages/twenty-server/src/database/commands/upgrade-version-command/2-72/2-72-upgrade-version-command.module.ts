import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { RemoveGoToPrefixFromCommandMenuItemLabelsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796733558000-remove-go-to-prefix-from-command-menu-item-labels.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [RemoveGoToPrefixFromCommandMenuItemLabelsCommand],
})
export class V2_72_UpgradeVersionCommandModule {}
