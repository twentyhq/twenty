import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { UpdateDataManipulationSkillConfirmWithQuestionCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796643325341-update-data-manipulation-skill-confirm-with-question.command';
import { FixGoToSecurityCommandMenuItemPathCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796645929000-fix-go-to-security-command-menu-item-path.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    UpdateDataManipulationSkillConfirmWithQuestionCommand,
    FixGoToSecurityCommandMenuItemPathCommand,
  ],
})
export class V2_70_UpgradeVersionCommandModule {}
