import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { HandOverMarketplaceApplicationStandaloneRolesCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796208411510-hand-over-marketplace-application-standalone-roles.command';
import { RemoveRowLevelPermissionsFromApplicationRequestedRolesCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796209310560-remove-row-level-permissions-from-application-requested-roles.command';
import { RestoreRoleAccessToChannelTargetsAndParticipantsCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796225330161-restore-role-access-to-channel-targets-and-participants.command';
import { UpdateWorkflowBuildingSkillDraftEmailStepCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796312838299-update-workflow-building-skill-draft-email-step.command';
import { RepairSkippedDeferredRelationOperationsCommand } from 'src/database/commands/upgrade-version-command/2-67/2-67-workspace-command-1796316900452-repair-skipped-deferred-relation-operations.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceMetadataVersionModule } from 'src/engine/metadata-modules/workspace-metadata-version/workspace-metadata-version.module';
import { WorkspaceSchemaManagerModule } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';
import { WorkspaceMigrationRunnerModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/workspace-migration-runner.module';

@Module({
  imports: [
    ApplicationModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMetadataVersionModule,
    WorkspaceMigrationModule,
    WorkspaceMigrationRunnerModule,
    WorkspaceSchemaManagerModule,
  ],
  providers: [
    HandOverMarketplaceApplicationStandaloneRolesCommand,
    RemoveRowLevelPermissionsFromApplicationRequestedRolesCommand,
    RestoreRoleAccessToChannelTargetsAndParticipantsCommand,
    UpdateWorkflowBuildingSkillDraftEmailStepCommand,
    RepairSkippedDeferredRelationOperationsCommand,
  ],
})
export class V2_67_UpgradeVersionCommandModule {}
