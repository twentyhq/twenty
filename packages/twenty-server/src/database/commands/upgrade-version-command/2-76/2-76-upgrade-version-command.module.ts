import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddInboxThreadAvatarCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798046416105-add-inbox-thread-avatar.command';
import { SyncStandardPermissionFlagPresentationCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798190160644-sync-standard-permission-flag-presentation.command';
import { RewriteLegacyAiRunScopesCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798124573587-rewrite-legacy-ai-run-scopes.command';
import { BackfillWorkflowRunAsCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798051963137-backfill-workflow-run-as.command';
import { UnpinSeeWorkflowRunsCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798121048186-unpin-see-workflow-runs.command';
import { UpdateSkillsToGenericRecordToolNamesCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798205674008-update-skills-to-generic-record-tool-names.command';
import { ExcludeUnsetTargetsFromTargetIndexesCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798205852481-exclude-unset-targets-from-target-indexes.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { RoleTargetModule } from 'src/engine/metadata-modules/role-target/role-target.module';
import { WorkspaceSchemaManagerModule } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    RoleTargetModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
    WorkspaceSchemaManagerModule,
  ],
  providers: [
    AddInboxThreadAvatarCommand,
    BackfillWorkflowRunAsCommand,
    UnpinSeeWorkflowRunsCommand,
    RewriteLegacyAiRunScopesCommand,
    SyncStandardPermissionFlagPresentationCommand,
    UpdateSkillsToGenericRecordToolNamesCommand,
    ExcludeUnsetTargetsFromTargetIndexesCommand,
  ],
})
export class V2_76_UpgradeVersionCommandModule {}
