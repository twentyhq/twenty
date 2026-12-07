import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { UpdateWorkflowBuildingSkillDraftMailboxAndDefaultsCommand } from 'src/database/commands/upgrade-version-command/2-71/2-71-workspace-command-1796660193057-update-workflow-building-skill-draft-mailbox-and-defaults.command';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [UpdateWorkflowBuildingSkillDraftMailboxAndDefaultsCommand],
})
export class V2_71_UpgradeVersionCommandModule {}
