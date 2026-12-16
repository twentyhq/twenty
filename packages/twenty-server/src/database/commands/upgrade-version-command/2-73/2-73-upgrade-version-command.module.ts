import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { AddCallSummaryAndRecordingTabsCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797328716919-add-call-summary-and-recording-tabs.command';
import { AddPhoneAndEmailCategoryColumnsCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797430997476-add-phone-and-email-category-columns.command';
import { AddChatUnreadMessageCountCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1796917335000-add-chat-unread-message-count.command';
import { ShowInboxCommandsOnSelectAllCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797349720738-show-inbox-commands-on-select-all.command';
import { UpdateCampaignEmailCommandMenuItemsCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797381530835-update-campaign-email-command-menu-items.command';
import { UpdateDashboardBuildingSkillAskBeforeDataModelCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797325311021-update-dashboard-building-skill-ask-before-data-model.command';
import { DropKeysWorkflowSchemasDoNotDeclareCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797411294449-drop-keys-workflow-schemas-do-not-declare.command';
import { MoveCallStartedAtNextToTitleCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797355962667-move-call-started-at-next-to-title.command';
import { UpdateDashboardBuildingSkillBuildDirectlyCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797281415325-update-dashboard-building-skill-build-directly.command';
import { UpdateWorkflowBuildingSkillUseDefaultsCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797430604106-update-workflow-building-skill-use-defaults.command';
import { UpdateDashboardBuildingSkillWidgetDataAndTabsCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797434353885-update-dashboard-building-skill-widget-data-and-tabs.command';
import { UpdateDashboardBuildingSkillWidgetDataAndTabsCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797421273928-update-dashboard-building-skill-widget-data-and-tabs.command';
import { UpdateDashboardBuildingSkillSavePageLayoutCommand } from 'src/database/commands/upgrade-version-command/2-73/2-73-workspace-command-1797423125399-update-dashboard-building-skill-save-page-layout.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { WorkspaceSchemaManagerModule } from 'src/engine/twenty-orm/workspace-schema-manager/workspace-schema-manager.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    ApplicationModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
    WorkspaceSchemaManagerModule,
  ],
  providers: [
    AddChatUnreadMessageCountCommand,
    UpdateDashboardBuildingSkillBuildDirectlyCommand,
    UpdateDashboardBuildingSkillAskBeforeDataModelCommand,
    UpdateWorkflowBuildingSkillUseDefaultsCommand,
    AddCallSummaryAndRecordingTabsCommand,
    ShowInboxCommandsOnSelectAllCommand,
    MoveCallStartedAtNextToTitleCommand,
    UpdateCampaignEmailCommandMenuItemsCommand,
    DropKeysWorkflowSchemasDoNotDeclareCommand,
    AddPhoneAndEmailCategoryColumnsCommand,
    UpdateDashboardBuildingSkillWidgetDataAndTabsCommand,
    UpdateDashboardBuildingSkillSavePageLayoutCommand,
  ],
})
export class V2_73_UpgradeVersionCommandModule {}
