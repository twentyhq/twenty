import { WorkspaceMigrationWorkflowVersionActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow-version/workspace-migration-workflow-version-actions-builder.service';
import { WorkspaceMigrationWorkflowActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow/workspace-migration-workflow-actions-builder.service';
import { Module } from '@nestjs/common';

import { MetricsModule } from 'src/engine/core-modules/metrics/metrics.module';
import { FlatFieldMetadataTypeValidatorService } from 'src/engine/metadata-modules/flat-field-metadata/services/flat-field-metadata-type-validator.service';
import { WorkspaceMigrationAgentActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/agent/workspace-migration-agent-actions-builder.service';
import { WorkspaceMigrationCommandMenuItemActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/command-menu-item/workspace-migration-command-menu-item-actions-builder.service';
import { WorkspaceMigrationFieldPermissionActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field-permission/workspace-migration-field-permission-actions-builder.service';
import { WorkspaceMigrationFieldActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/workspace-migration-field-actions-builder.service';
import { WorkspaceMigrationFrontComponentActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/front-component/workspace-migration-front-component-actions-builder.service';
import { WorkspaceMigrationIndexActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/index/workspace-migration-index-actions-builder.service';
import { WorkspaceMigrationLogicFunctionActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/logic-function/workspace-migration-logic-function-actions-builder.service';
import { WorkspaceMigrationNavigationMenuItemActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/navigation-menu-item/workspace-migration-navigation-menu-item-actions-builder.service';
import { WorkspaceMigrationObjectPermissionActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object-permission/workspace-migration-object-permission-actions-builder.service';
import { WorkspaceMigrationObjectActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object/workspace-migration-object-actions-builder.service';
import { WorkspaceMigrationPageLayoutTabActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/workspace-migration-page-layout-tab-actions-builder.service';
import { WorkspaceMigrationPageLayoutFilterActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter/workspace-migration-page-layout-filter-actions-builder.service';
import { WorkspaceMigrationPageLayoutFilterBindingActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter-binding/workspace-migration-page-layout-filter-binding-actions-builder.service';
import { WorkspaceMigrationPageLayoutWidgetActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-widget/workspace-migration-page-layout-widget-actions-builder.service';
import { WorkspaceMigrationPageLayoutActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout/workspace-migration-page-layout-actions-builder.service';
import { WorkspaceMigrationPermissionFlagActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/permission-flag/workspace-migration-permission-flag-actions-builder.service';
import { WorkspaceMigrationRolePermissionFlagActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-permission-flag/workspace-migration-role-permission-flag-actions-builder.service';
import { WorkspaceMigrationRoleApplicationActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-application/workspace-migration-role-application-actions-builder.service';
import { WorkspaceMigrationRoleTargetActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-target/workspace-migration-role-target-actions-builder.service';
import { WorkspaceMigrationRoleActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role/workspace-migration-role-actions-builder.service';
import { WorkspaceMigrationRowLevelPermissionPredicateGroupActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/row-level-permission-predicate-group/workspace-migration-row-level-permission-predicate-group-actions-builder.service';
import { WorkspaceMigrationRowLevelPermissionRuleActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/row-level-permission-rule/workspace-migration-row-level-permission-rule-actions-builder.service';
import { WorkspaceMigrationRowLevelPermissionPredicateActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/row-level-permission-predicate/workspace-migration-row-level-permission-predicate-actions-builder.service';
import { WorkspaceMigrationSkillActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/skill/workspace-migration-skill-actions-builder.service';
import { WorkspaceMigrationViewFieldGroupActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field-group/workspace-migration-view-field-group-actions-builder.service';
import { WorkspaceMigrationViewFieldActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field/workspace-migration-view-field-actions-builder.service';
import { WorkspaceMigrationViewFilterGroupActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-filter-group/workspace-migration-view-filter-group-actions-builder.service';
import { WorkspaceMigrationViewFilterActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-filter/workspace-migration-view-filter-actions-builder.service';
import { WorkspaceMigrationViewGroupActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-group/workspace-migration-view-group-actions-builder.service';
import { WorkspaceMigrationViewSortActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-sort/workspace-migration-view-sort-actions.builder.service';
import { WorkspaceMigrationViewActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view/workspace-migration-view-actions-builder.service';
import { WorkspaceMigrationApplicationVariableActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/application-variable/workspace-migration-application-variable-actions-builder.service';
import { WorkspaceMigrationMcpServerActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/mcp-server/workspace-migration-mcp-server-actions-builder.service';
import { WorkspaceMigrationWebhookActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/webhook/workspace-migration-webhook-actions-builder.service';
import { WorkspaceMigrationConnectionProviderActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/connection-provider/workspace-migration-connection-provider-actions-builder.service';
import { WorkspaceMigrationMessagingProviderActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/messaging-provider/workspace-migration-messaging-provider-actions-builder.service';
import { WorkspaceMigrationTriggerActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/trigger/workspace-migration-trigger-actions-builder.service';
import { WorkspaceMigrationEventMetadataActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/event-metadata/workspace-migration-event-metadata-actions-builder.service';
import { WorkspaceMigrationTimelineActivityTypeActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/timeline-activity-type/workspace-migration-timeline-activity-type-actions-builder.service';
import { WorkspaceMigrationInboxChannelActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel/workspace-migration-inbox-channel-actions-builder.service';
import { WorkspaceMigrationInboxChannelRoleActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel-role/workspace-migration-inbox-channel-role-actions-builder.service';
import { WorkspaceMigrationSettingsMenuItemActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/settings-menu-item/workspace-migration-settings-menu-item-actions-builder.service';
import { WorkspaceMigrationFieldMetadataOptionActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field-metadata-option/workspace-migration-field-metadata-option-actions-builder.service';
import { WorkspaceMigrationRelatedRecordPathActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/related-record-path/workspace-migration-related-record-path-actions-builder.service';
import { WorkspaceMigrationValidationRuleActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/validation-rule/workspace-migration-validation-rule-actions-builder.service';
import { WorkspaceMigrationSearchFieldMetadataActionsBuilderService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/search-field-metadata/workspace-migration-search-field-metadata-actions.builder.service';
import { WorkspaceMigrationBuilderValidatorsModule } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/workspace-migration-builder-validators.module';

@Module({
  imports: [WorkspaceMigrationBuilderValidatorsModule, MetricsModule],
  providers: [
    WorkspaceMigrationWorkflowActionsBuilderService,
    WorkspaceMigrationWorkflowVersionActionsBuilderService,
    FlatFieldMetadataTypeValidatorService,
    WorkspaceMigrationObjectActionsBuilderService,
    WorkspaceMigrationViewActionsBuilderService,
    WorkspaceMigrationViewFieldActionsBuilderService,
    WorkspaceMigrationViewFilterActionsBuilderService,
    WorkspaceMigrationViewFilterGroupActionsBuilderService,
    WorkspaceMigrationViewGroupActionsBuilderService,
    WorkspaceMigrationViewFieldGroupActionsBuilderService,
    WorkspaceMigrationViewSortActionsBuilderService,
    WorkspaceMigrationFieldPermissionActionsBuilderService,
    WorkspaceMigrationObjectPermissionActionsBuilderService,
    WorkspaceMigrationRolePermissionFlagActionsBuilderService,
    WorkspaceMigrationRoleApplicationActionsBuilderService,
    WorkspaceMigrationPermissionFlagActionsBuilderService,
    WorkspaceMigrationIndexActionsBuilderService,
    WorkspaceMigrationLogicFunctionActionsBuilderService,
    WorkspaceMigrationFieldActionsBuilderService,
    WorkspaceMigrationRoleActionsBuilderService,
    WorkspaceMigrationRoleTargetActionsBuilderService,
    WorkspaceMigrationAgentActionsBuilderService,
    WorkspaceMigrationSkillActionsBuilderService,
    WorkspaceMigrationCommandMenuItemActionsBuilderService,
    WorkspaceMigrationNavigationMenuItemActionsBuilderService,
    WorkspaceMigrationPageLayoutActionsBuilderService,
    WorkspaceMigrationPageLayoutWidgetActionsBuilderService,
    WorkspaceMigrationPageLayoutTabActionsBuilderService,
    WorkspaceMigrationPageLayoutFilterActionsBuilderService,
    WorkspaceMigrationPageLayoutFilterBindingActionsBuilderService,
    WorkspaceMigrationRowLevelPermissionPredicateActionsBuilderService,
    WorkspaceMigrationRowLevelPermissionPredicateGroupActionsBuilderService,
    WorkspaceMigrationRowLevelPermissionRuleActionsBuilderService,
    WorkspaceMigrationFrontComponentActionsBuilderService,
    WorkspaceMigrationWebhookActionsBuilderService,
    WorkspaceMigrationMcpServerActionsBuilderService,
    WorkspaceMigrationApplicationVariableActionsBuilderService,
    WorkspaceMigrationConnectionProviderActionsBuilderService,
    WorkspaceMigrationMessagingProviderActionsBuilderService,
    WorkspaceMigrationEventMetadataActionsBuilderService,
    WorkspaceMigrationTriggerActionsBuilderService,
    WorkspaceMigrationTimelineActivityTypeActionsBuilderService,
    WorkspaceMigrationSettingsMenuItemActionsBuilderService,
    WorkspaceMigrationInboxChannelActionsBuilderService,
    WorkspaceMigrationInboxChannelRoleActionsBuilderService,
    WorkspaceMigrationFieldMetadataOptionActionsBuilderService,
    WorkspaceMigrationRelatedRecordPathActionsBuilderService,
    WorkspaceMigrationValidationRuleActionsBuilderService,
    WorkspaceMigrationSearchFieldMetadataActionsBuilderService,
  ],
  exports: [
    WorkspaceMigrationWorkflowActionsBuilderService,
    WorkspaceMigrationWorkflowVersionActionsBuilderService,
    WorkspaceMigrationViewActionsBuilderService,
    WorkspaceMigrationIndexActionsBuilderService,
    WorkspaceMigrationObjectActionsBuilderService,
    WorkspaceMigrationViewFieldActionsBuilderService,
    WorkspaceMigrationViewFilterActionsBuilderService,
    WorkspaceMigrationViewFilterGroupActionsBuilderService,
    WorkspaceMigrationViewGroupActionsBuilderService,
    WorkspaceMigrationViewFieldGroupActionsBuilderService,
    WorkspaceMigrationViewSortActionsBuilderService,
    WorkspaceMigrationFieldPermissionActionsBuilderService,
    WorkspaceMigrationObjectPermissionActionsBuilderService,
    WorkspaceMigrationRolePermissionFlagActionsBuilderService,
    WorkspaceMigrationRoleApplicationActionsBuilderService,
    WorkspaceMigrationPermissionFlagActionsBuilderService,
    WorkspaceMigrationFieldActionsBuilderService,
    WorkspaceMigrationLogicFunctionActionsBuilderService,
    WorkspaceMigrationRoleActionsBuilderService,
    WorkspaceMigrationRoleTargetActionsBuilderService,
    WorkspaceMigrationAgentActionsBuilderService,
    WorkspaceMigrationSkillActionsBuilderService,
    WorkspaceMigrationCommandMenuItemActionsBuilderService,
    WorkspaceMigrationNavigationMenuItemActionsBuilderService,
    WorkspaceMigrationPageLayoutActionsBuilderService,
    WorkspaceMigrationPageLayoutWidgetActionsBuilderService,
    WorkspaceMigrationPageLayoutTabActionsBuilderService,
    WorkspaceMigrationPageLayoutFilterActionsBuilderService,
    WorkspaceMigrationPageLayoutFilterBindingActionsBuilderService,
    WorkspaceMigrationRowLevelPermissionPredicateActionsBuilderService,
    WorkspaceMigrationRowLevelPermissionPredicateGroupActionsBuilderService,
    WorkspaceMigrationRowLevelPermissionRuleActionsBuilderService,
    WorkspaceMigrationFrontComponentActionsBuilderService,
    WorkspaceMigrationWebhookActionsBuilderService,
    WorkspaceMigrationMcpServerActionsBuilderService,
    WorkspaceMigrationApplicationVariableActionsBuilderService,
    WorkspaceMigrationConnectionProviderActionsBuilderService,
    WorkspaceMigrationMessagingProviderActionsBuilderService,
    WorkspaceMigrationEventMetadataActionsBuilderService,
    WorkspaceMigrationTriggerActionsBuilderService,
    WorkspaceMigrationTimelineActivityTypeActionsBuilderService,
    WorkspaceMigrationSettingsMenuItemActionsBuilderService,
    WorkspaceMigrationInboxChannelActionsBuilderService,
    WorkspaceMigrationInboxChannelRoleActionsBuilderService,
    WorkspaceMigrationFieldMetadataOptionActionsBuilderService,
    WorkspaceMigrationRelatedRecordPathActionsBuilderService,
    WorkspaceMigrationValidationRuleActionsBuilderService,
    WorkspaceMigrationSearchFieldMetadataActionsBuilderService,
  ],
})
export class WorkspaceMigrationBuilderModule {}
