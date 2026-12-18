import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddMessageIsEditedCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797455735148-add-message-is-edited.command';
import { AddInboxUnassignedViewCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797502389917-add-inbox-unassigned-view.command';
import { CompleteInboxChannelViewsCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797502810955-complete-inbox-channel-views.command';
import { RemoveFavoriteChatsSectionsCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797520425836-remove-favorite-chats-sections.command';
import { RequireCallDirectionAndParticipantRoleCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797525462798-require-call-direction-and-participant-role.command';
import { UpdateDashboardBuildingSkillDashboardFiltersCommand } from 'src/database/commands/upgrade-version-command/2-74/2-74-workspace-command-1797587363470-update-dashboard-building-skill-dashboard-filters.command';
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
    AddMessageIsEditedCommand,
    AddInboxUnassignedViewCommand,
    CompleteInboxChannelViewsCommand,
    RemoveFavoriteChatsSectionsCommand,
    RequireCallDirectionAndParticipantRoleCommand,
    UpdateDashboardBuildingSkillDashboardFiltersCommand,
  ],
})
export class V2_74_UpgradeVersionCommandModule {}
