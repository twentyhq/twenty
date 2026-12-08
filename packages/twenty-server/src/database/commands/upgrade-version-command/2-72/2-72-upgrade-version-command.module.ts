import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { UpdateWorkflowBuildingSkillDraftMailboxAndDefaultsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796739943713-update-workflow-building-skill-draft-mailbox-and-defaults.command';
import { SyncCallStandardObjectsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796727238881-sync-call-standard-objects.command';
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
    UpdateWorkflowBuildingSkillDraftMailboxAndDefaultsCommand,
    SyncCallStandardObjectsCommand,
  ],
})
export class V2_72_UpgradeVersionCommandModule {}
