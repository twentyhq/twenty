import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { PinNewChatOnInboxListsCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797593995803-pin-new-chat-on-inbox-lists.command';
import { UpdateDashboardBuildingSkillDashboardFiltersCommand } from 'src/database/commands/upgrade-version-command/2-75/2-75-workspace-command-1797595546448-update-dashboard-building-skill-dashboard-filters.command';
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
    PinNewChatOnInboxListsCommand,
    UpdateDashboardBuildingSkillDashboardFiltersCommand,
  ],
})
export class V2_75_UpgradeVersionCommandModule {}
