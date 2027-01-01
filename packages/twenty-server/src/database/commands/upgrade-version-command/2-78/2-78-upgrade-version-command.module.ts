import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddWorkflowSettingsCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798633216257-add-workflow-settings-command-menu-item.command';
import { RemoveFunctionsPageFlagCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798637405290-remove-functions-page-flag.command';
import { CreateViewAndInboxChannelPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798643301739-create-view-and-inbox-channel-permission-flags.command';
import { AddWebhooksToAutomationsNavigationCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798647439260-add-webhooks-to-automations-navigation.command';
import { CreateWebhookPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798647499260-create-webhook-permission-flags.command';
import { CreateStandardEventMetadataCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798651667677-create-standard-event-metadata.command';
import { AddShareWorkflowCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798655722767-add-share-workflow-command-menu-item.command';
import { AddChangeRecordAvatarCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798711501920-add-change-record-avatar-command-menu-item.command';
import { CreatePageLayoutAndFrontComponentPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798720783851-create-page-layout-and-front-component-permission-flags.command';
import { SyncMissingChatAccessGroupsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798784604000-sync-missing-chat-access-groups.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { AccessGroupComputationModule } from 'src/engine/permissions/internal/access-group/access-group-computation.module';
import { RecordPermissionRepositoryModule } from 'src/engine/permissions/internal/record-permission-repository/record-permission-repository.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    AccessGroupComputationModule,
    ApplicationModule,
    RecordPermissionRepositoryModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    AddWorkflowSettingsCommandMenuItemCommand,
    RemoveFunctionsPageFlagCommand,
    CreateViewAndInboxChannelPermissionFlagsCommand,
    AddWebhooksToAutomationsNavigationCommand,
    CreateWebhookPermissionFlagsCommand,
    CreateStandardEventMetadataCommand,
    AddShareWorkflowCommandMenuItemCommand,
    AddChangeRecordAvatarCommandMenuItemCommand,
    CreatePageLayoutAndFrontComponentPermissionFlagsCommand,
    SyncMissingChatAccessGroupsCommand,
  ],
})
export class V2_78_UpgradeVersionCommandModule {}
