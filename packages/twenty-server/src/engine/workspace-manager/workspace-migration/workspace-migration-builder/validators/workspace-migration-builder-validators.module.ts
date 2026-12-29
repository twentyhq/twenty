import { FlatWorkflowVersionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-workflow-version-validator.service';
import { FlatWorkflowValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-workflow-validator.service';
import { Module } from '@nestjs/common';

import { FlatFieldMetadataTypeValidatorService } from 'src/engine/metadata-modules/flat-field-metadata/services/flat-field-metadata-type-validator.service';
import { FlatPageLayoutWidgetTypeValidatorService } from 'src/engine/metadata-modules/flat-page-layout-widget/services/flat-page-layout-widget-type-validator.service';
import { FlatAgentValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-agent-validator.service';
import { FlatCommandMenuItemValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-command-menu-item-validator.service';
import { FlatFieldMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-metadata-validator.service';
import { FlatFieldPermissionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-permission-validator.service';
import { FlatFrontComponentValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-front-component-validator.service';
import { FlatIndexValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-index-metadata-validator.service';
import { FlatLogicFunctionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-logic-function-validator.service';
import { FlatNavigationMenuItemValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-navigation-menu-item-validator.service';
import { FlatObjectMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-object-metadata-validator.service';
import { FlatObjectPermissionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-object-permission-validator.service';
import { FlatPageLayoutTabValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-tab-validator.service';
import { FlatPageLayoutFilterValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-filter-validator.service';
import { FlatPageLayoutValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-validator.service';
import { FlatPageLayoutWidgetValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-widget-validator.service';
import { FlatRolePermissionFlagValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-permission-flag-validator.service';
import { FlatRoleApplicationValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-application-validator.service';
import { FlatRoleTargetValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-target-validator.service';
import { FlatRoleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-validator.service';
import { FlatRowLevelPermissionPredicateGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-predicate-group-validator.service';
import { FlatRowLevelPermissionRuleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-rule-validator.service';
import { FlatRowLevelPermissionPredicateValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-predicate-validator.service';
import { FlatSkillValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-skill-validator.service';
import { FlatViewFieldGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-field-group-validator.service';
import { FlatViewFieldValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-field-validator.service';
import { FlatViewFilterGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-filter-group-validator.service';
import { FlatViewGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-group-validator.service';
import { FlatViewSortValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-sort-validator.service';
import { FlatApplicationVariableValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-application-variable-validator.service';
import { FlatMcpServerValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-mcp-server-validator.service';
import { FlatWebhookValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-webhook-validator.service';
import { FlatConnectionProviderValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-connection-provider-validator.service';
import { FlatMessagingProviderValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-messaging-provider-validator.service';
import { FlatTriggerValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-trigger-validator.service';
import { FlatEventMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-event-metadata-validator.service';
import { FlatTimelineActivityTypeValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-timeline-activity-type-validator.service';
import { FlatInboxChannelRoleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-inbox-channel-role-validator.service';
import { FlatInboxChannelValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-inbox-channel-validator.service';
import { FlatSettingsMenuItemValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-settings-menu-item-validator.service';
import { FlatFieldMetadataOptionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-metadata-option-validator.service';
import { FlatRelatedRecordPathValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-related-record-path-validator.service';
import { FlatValidationRuleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-validation-rule-validator.service';
import { FlatSearchFieldMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-search-field-metadata-validator.service';

@Module({
  providers: [
    FlatWorkflowValidatorService,
    FlatWorkflowVersionValidatorService,
    FlatViewFieldValidatorService,
    FlatViewFilterGroupValidatorService,
    FlatViewGroupValidatorService,
    FlatViewFieldGroupValidatorService,
    FlatViewSortValidatorService,
    FlatFieldPermissionValidatorService,
    FlatObjectPermissionValidatorService,
    FlatRolePermissionFlagValidatorService,
    FlatRoleApplicationValidatorService,
    FlatIndexValidatorService,
    FlatFieldMetadataValidatorService,
    FlatObjectMetadataValidatorService,
    FlatLogicFunctionValidatorService,
    FlatFieldMetadataTypeValidatorService,
    FlatPageLayoutWidgetTypeValidatorService,
    FlatRoleValidatorService,
    FlatRoleTargetValidatorService,
    FlatAgentValidatorService,
    FlatSkillValidatorService,
    FlatCommandMenuItemValidatorService,
    FlatNavigationMenuItemValidatorService,
    FlatPageLayoutValidatorService,
    FlatPageLayoutWidgetValidatorService,
    FlatPageLayoutTabValidatorService,
    FlatPageLayoutFilterValidatorService,
    FlatRowLevelPermissionPredicateValidatorService,
    FlatRowLevelPermissionPredicateGroupValidatorService,
    FlatRowLevelPermissionRuleValidatorService,
    FlatFrontComponentValidatorService,
    FlatWebhookValidatorService,
    FlatMcpServerValidatorService,
    FlatApplicationVariableValidatorService,
    FlatConnectionProviderValidatorService,
    FlatMessagingProviderValidatorService,
    FlatEventMetadataValidatorService,
    FlatTriggerValidatorService,
    FlatTimelineActivityTypeValidatorService,
    FlatSettingsMenuItemValidatorService,
    FlatInboxChannelValidatorService,
    FlatInboxChannelRoleValidatorService,
    FlatFieldMetadataOptionValidatorService,
    FlatRelatedRecordPathValidatorService,
    FlatValidationRuleValidatorService,
    FlatSearchFieldMetadataValidatorService,
  ],
  exports: [
    FlatWorkflowValidatorService,
    FlatWorkflowVersionValidatorService,
    FlatViewFieldValidatorService,
    FlatViewFilterGroupValidatorService,
    FlatViewGroupValidatorService,
    FlatViewFieldGroupValidatorService,
    FlatViewSortValidatorService,
    FlatFieldPermissionValidatorService,
    FlatObjectPermissionValidatorService,
    FlatRolePermissionFlagValidatorService,
    FlatRoleApplicationValidatorService,
    FlatIndexValidatorService,
    FlatFieldMetadataValidatorService,
    FlatObjectMetadataValidatorService,
    FlatLogicFunctionValidatorService,
    FlatRoleValidatorService,
    FlatRoleTargetValidatorService,
    FlatAgentValidatorService,
    FlatSkillValidatorService,
    FlatCommandMenuItemValidatorService,
    FlatNavigationMenuItemValidatorService,
    FlatPageLayoutValidatorService,
    FlatPageLayoutWidgetValidatorService,
    FlatPageLayoutTabValidatorService,
    FlatPageLayoutFilterValidatorService,
    FlatRowLevelPermissionPredicateValidatorService,
    FlatRowLevelPermissionPredicateGroupValidatorService,
    FlatRowLevelPermissionRuleValidatorService,
    FlatFrontComponentValidatorService,
    FlatWebhookValidatorService,
    FlatMcpServerValidatorService,
    FlatApplicationVariableValidatorService,
    FlatConnectionProviderValidatorService,
    FlatMessagingProviderValidatorService,
    FlatEventMetadataValidatorService,
    FlatTriggerValidatorService,
    FlatTimelineActivityTypeValidatorService,
    FlatSettingsMenuItemValidatorService,
    FlatInboxChannelValidatorService,
    FlatInboxChannelRoleValidatorService,
    FlatFieldMetadataOptionValidatorService,
    FlatRelatedRecordPathValidatorService,
    FlatValidationRuleValidatorService,
    FlatSearchFieldMetadataValidatorService,
  ],
})
export class WorkspaceMigrationBuilderValidatorsModule {}
