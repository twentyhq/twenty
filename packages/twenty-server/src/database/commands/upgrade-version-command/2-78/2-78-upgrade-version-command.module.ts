import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddShareWorkflowCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798644100417-add-share-workflow-command-menu-item.command';
import { AddWorkflowSettingsCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798633216257-add-workflow-settings-command-menu-item.command';
import { RemoveFunctionsPageFlagCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798637405290-remove-functions-page-flag.command';
import { CreateViewAndInboxChannelPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798643301739-create-view-and-inbox-channel-permission-flags.command';
import { AddWebhooksToAutomationsNavigationCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798647439260-add-webhooks-to-automations-navigation.command';
import { CreateWebhookPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798647499260-create-webhook-permission-flags.command';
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
    AddWorkflowSettingsCommandMenuItemCommand,
    RemoveFunctionsPageFlagCommand,
    CreateViewAndInboxChannelPermissionFlagsCommand,
    AddWebhooksToAutomationsNavigationCommand,
    CreateWebhookPermissionFlagsCommand,
    AddShareWorkflowCommandMenuItemCommand,
  ],
})
export class V2_78_UpgradeVersionCommandModule {}
