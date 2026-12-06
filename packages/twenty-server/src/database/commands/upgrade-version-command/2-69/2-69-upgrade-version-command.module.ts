import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { UpdateDataManipulationSkillConfirmWithQuestionCommand } from 'src/database/commands/upgrade-version-command/2-69/2-69-workspace-command-1796569586464-update-data-manipulation-skill-confirm-with-question.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [UpdateDataManipulationSkillConfirmWithQuestionCommand],
})
export class V2_69_UpgradeVersionCommandModule {}
