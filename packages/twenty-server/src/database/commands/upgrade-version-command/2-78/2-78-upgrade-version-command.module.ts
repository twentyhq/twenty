import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddWorkflowSettingsCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798633216257-add-workflow-settings-command-menu-item.command';
import { RemoveFunctionsPageFlagCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798637405290-remove-functions-page-flag.command';
import { AddWebhooksToAutomationsNavigationCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798638389469-add-webhooks-to-automations-navigation.command';
import { CreateWebhookPermissionFlagsCommand } from 'src/database/commands/upgrade-version-command/2-78/2-78-workspace-command-1798643127483-create-webhook-permission-flags.command';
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
    AddWebhooksToAutomationsNavigationCommand,
    CreateWebhookPermissionFlagsCommand,
  ],
})
export class V2_78_UpgradeVersionCommandModule {}
