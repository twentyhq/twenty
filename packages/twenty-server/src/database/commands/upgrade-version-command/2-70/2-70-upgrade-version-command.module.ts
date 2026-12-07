import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { ConvertSkillNamesToKebabCaseCommand } from 'src/database/commands/upgrade-version-command/2-70/2-70-workspace-command-1796638057641-convert-skill-names-to-kebab-case.command';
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
  providers: [ConvertSkillNamesToKebabCaseCommand],
})
export class V2_70_UpgradeVersionCommandModule {}
