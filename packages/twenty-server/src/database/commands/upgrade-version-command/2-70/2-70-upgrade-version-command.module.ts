import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { UpdateDataManipulationSkillConfirmWithQuestionCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796643325341-update-data-manipulation-skill-confirm-with-question.command';
import { FixGoToSecurityCommandMenuItemPathCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796645929000-fix-go-to-security-command-menu-item-path.command';
import { ConvertSkillNamesToKebabCaseCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796652609144-convert-skill-names-to-kebab-case.command';
import { CopyCommandMenuItemRulesToTreesCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796656600000-copy-command-menu-item-rules-to-trees.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    FeatureFlagModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    UpdateDataManipulationSkillConfirmWithQuestionCommand,
    FixGoToSecurityCommandMenuItemPathCommand,
    ConvertSkillNamesToKebabCaseCommand,
    CopyCommandMenuItemRulesToTreesCommand,
  ],
})
export class V2_70_UpgradeVersionCommandModule {}
