import { Module } from '@nestjs/common';

import { WorkspaceIteratorModule } from 'src/database/commands/command-runners/workspace-iterator.module';
import { SyncCallStandardObjectsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796727238881-sync-call-standard-objects.command';
import { RemoveGoToPrefixFromCommandMenuItemLabelsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796733558000-remove-go-to-prefix-from-command-menu-item-labels.command';
import { ListEveryCallParticipantCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796797686864-list-every-call-participant.command';
import { SyncCallViewsAndRecordPagesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796797695120-sync-call-views-and-record-pages.command';
import { UpdateRolesSkillAccessModelCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796810082936-update-roles-skill-access-model.command';
import { CopyCommandMenuItemRulesToTreesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796904883949-copy-command-menu-item-rules-to-trees.command';
import { UpdateViewAndDashboardBuildingSkillsToolArgumentsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796860027430-update-view-and-dashboard-building-skills-tool-arguments.command';
import { UpdateSkillsToObjectAndFieldToolNamesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797009622129-update-skills-to-object-and-field-tool-names.command';
import { UpdateSkillsToViewToolNamesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797030140157-update-skills-to-view-tool-names.command';
import { UpdateSkillsToNameReferencesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796993010517-update-skills-to-name-references.command';
import { RepointDomainsCommandMenuItemCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1796914068000-repoint-domains-command-menu-item.command';
import { SortInboxThreadViewsByLastActivityCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797007564608-sort-inbox-thread-views-by-last-activity.command';
import { UpdateWorkflowBuildingSkillBuildWithStatedDefaultsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797017975953-update-workflow-building-skill-build-with-stated-defaults.command';
import { CopyRemainingPageLayoutWidgetRulesToConditionalAvailabilityCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797027348504-copy-remaining-page-layout-widget-rules-to-conditional-availability.command';
import { UpdateWorkflowBuildingSkillToolNamesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797031747989-update-workflow-building-skill-tool-names.command';
import { SwitchRemainingWorkspacesToChatAccessRulesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797087157000-switch-remaining-workspaces-to-chat-access-rules.command';
import { AgentChatRecordTargetsPathService } from 'src/database/commands/upgrade-version-command/2-72/services/agent-chat-record-targets-path.service';
import { AgentChatShareToParticipantService } from 'src/database/commands/upgrade-version-command/2-72/services/agent-chat-share-to-participant.service';
import { InboxThreadModule } from 'src/engine/metadata-modules/ai/ai-chat/inbox-thread.module';
import { InboxThreadAccessModule } from 'src/engine/permissions/inbox-thread-access/inbox-thread-access.module';
import { PrivateRecordModule } from 'src/engine/permissions/private-record/private-record.module';
import { RecordPermissionRepositoryModule } from 'src/engine/permissions/internal/record-permission-repository/record-permission-repository.module';
import { UpdateRolesSkillSetToolNamesCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797072571586-update-roles-skill-set-tool-names.command';
import { UpdateWorkflowBuildingSkillLifecycleToolsCommand } from 'src/database/commands/upgrade-version-command/2-72/2-72-workspace-command-1797072725002-update-workflow-building-skill-lifecycle-tools.command';
import { ApplicationModule } from 'src/engine/core-modules/application/application.module';
import { FeatureFlagModule } from 'src/engine/core-modules/feature-flag/feature-flag.module';
import { WorkspaceCacheModule } from 'src/engine/workspace-cache/workspace-cache.module';
import { WorkspaceMigrationModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration.module';

@Module({
  imports: [
    InboxThreadAccessModule,
    InboxThreadModule,
    ApplicationModule,
    FeatureFlagModule,
    PrivateRecordModule,
    RecordPermissionRepositoryModule,
    WorkspaceCacheModule,
    WorkspaceIteratorModule,
    WorkspaceMigrationModule,
  ],
  providers: [
    SyncCallStandardObjectsCommand,
    RemoveGoToPrefixFromCommandMenuItemLabelsCommand,
    ListEveryCallParticipantCommand,
    SyncCallViewsAndRecordPagesCommand,
    UpdateRolesSkillAccessModelCommand,
    UpdateViewAndDashboardBuildingSkillsToolArgumentsCommand,
    UpdateSkillsToNameReferencesCommand,
    UpdateSkillsToObjectAndFieldToolNamesCommand,
    UpdateSkillsToViewToolNamesCommand,
    CopyCommandMenuItemRulesToTreesCommand,
    RepointDomainsCommandMenuItemCommand,
    SortInboxThreadViewsByLastActivityCommand,
    UpdateWorkflowBuildingSkillBuildWithStatedDefaultsCommand,
    CopyRemainingPageLayoutWidgetRulesToConditionalAvailabilityCommand,
    UpdateWorkflowBuildingSkillToolNamesCommand,
    SwitchRemainingWorkspacesToChatAccessRulesCommand,
    AgentChatRecordTargetsPathService,
    AgentChatShareToParticipantService,
    UpdateRolesSkillSetToolNamesCommand,
    UpdateWorkflowBuildingSkillLifecycleToolsCommand,
  ],
})
export class V2_72_UpgradeVersionCommandModule {}
