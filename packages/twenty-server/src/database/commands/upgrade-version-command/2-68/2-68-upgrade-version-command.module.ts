import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddHomeNavigationMenuTabCommand } from 'src/database/commands/upgrade-version-command/2-68/2-68-workspace-command-1796387573412-add-home-navigation-menu-tab.command';
import { FixGoToSecurityCommandMenuItemPathCommand } from 'src/database/commands/upgrade-version-command/2-68/2-68-workspace-command-1796399295061-fix-go-to-security-command-menu-item-path.command';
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
    AddHomeNavigationMenuTabCommand,
    FixGoToSecurityCommandMenuItemPathCommand,
  ],
})
export class V2_68_UpgradeVersionCommandModule {}
