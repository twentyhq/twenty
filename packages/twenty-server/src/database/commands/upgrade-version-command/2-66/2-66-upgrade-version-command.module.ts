import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { ActWorkflowHeaderCommandsOnVersionOnScreenCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796034550718-act-workflow-header-commands-on-version-on-screen.command';
import { AddAiChatChannelAndRecordLinkCommandMenuItemsCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796028895963-add-ai-chat-channel-and-record-link-command-menu-items.command';
import { RemoveTwentyStandardApplicationRoleCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1795791151025-remove-twenty-standard-application-role.command';
import { MoveAdminRoleToWorkspaceCustomApplicationCommand } from 'src/database/commands/upgrade-version-command/2-66/2-66-workspace-command-1796032929828-move-admin-role-to-workspace-custom-application.command';
import { ApplicationGrantRoleModule } from 'src/engine/core-modules/application/application-grant-role/application-grant-role.module';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceMetadataVersionModule } from 'src/engine/metadata-modules/workspace-metadata-version/workspace-metadata-version.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationGrantRoleModule,
    ApplicationModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMetadataVersionModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    RemoveTwentyStandardApplicationRoleCommand,
    AddAiChatChannelAndRecordLinkCommandMenuItemsCommand,
    MoveAdminRoleToWorkspaceCustomApplicationCommand,
    ActWorkflowHeaderCommandsOnVersionOnScreenCommand,
  ],
})
export class V2_66_UpgradeVersionCommandModule {}
