import { type FlatTriggerMaps } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-maps.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import {
  type FlatCreateTriggerAction,
  type FlatDeleteTriggerAction,
  type FlatUpdateTriggerAction,
  type UniversalCreateTriggerAction,
  type UniversalDeleteTriggerAction,
  type UniversalUpdateTriggerAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/trigger/types/workspace-migration-trigger-action.type';
import { type FlatWorkflowVersionMaps } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version-maps.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflowMaps } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow-maps.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';
import { type UniversalFlatWorkflow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow.type';
import {
  type FlatCreateWorkflowVersionAction,
  type FlatDeleteWorkflowVersionAction,
  type FlatUpdateWorkflowVersionAction,
  type UniversalCreateWorkflowVersionAction,
  type UniversalDeleteWorkflowVersionAction,
  type UniversalUpdateWorkflowVersionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow-version/types/workspace-migration-workflow-version-action.type';
import {
  type FlatCreateWorkflowAction,
  type FlatDeleteWorkflowAction,
  type FlatUpdateWorkflowAction,
  type UniversalCreateWorkflowAction,
  type UniversalDeleteWorkflowAction,
  type UniversalUpdateWorkflowAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/workflow/types/workspace-migration-workflow-action.type';
import { type FlatAgentMaps } from 'src/engine/metadata-modules/flat-agent/types/flat-agent-maps.type';
import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatCommandMenuItemMaps } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item-maps.type';
import { type FlatConnectionProviderMaps } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider-maps.type';
import { type FlatConnectionProvider } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider.type';
import { type FlatMessagingProviderMaps } from 'src/engine/metadata-modules/flat-messaging-provider/types/flat-messaging-provider-maps.type';
import { type FlatMessagingProvider } from 'src/engine/metadata-modules/flat-messaging-provider/types/flat-messaging-provider.type';
import { type FlatEventMetadataMaps } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata-maps.type';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type FlatTimelineActivityTypeMaps } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type-maps.type';
import { type FlatTimelineActivityType } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type.type';
import { type FlatFieldMetadataOptionMaps } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option-maps.type';
import { type FlatFieldMetadataOption } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option.type';
import { type FlatRelatedRecordPathMaps } from 'src/engine/metadata-modules/flat-related-record-path/types/flat-related-record-path-maps.type';
import { type FlatRelatedRecordPath } from 'src/engine/metadata-modules/flat-related-record-path/types/flat-related-record-path.type';
import { type FlatValidationRuleMaps } from 'src/engine/metadata-modules/flat-validation-rule/types/flat-validation-rule-maps.type';
import { type FlatValidationRule } from 'src/engine/metadata-modules/flat-validation-rule/types/flat-validation-rule.type';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { type MetadataEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-entity.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatFieldPermissionMaps } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission-maps.type';
import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { type FlatFrontComponentMaps } from 'src/engine/metadata-modules/flat-front-component/types/flat-front-component-maps.type';
import { type FlatFrontComponent } from 'src/engine/metadata-modules/flat-front-component/types/flat-front-component.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatNavigationMenuItemMaps } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item-maps.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatObjectPermissionMaps } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission-maps.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatPageLayoutTabMaps } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab-maps.type';
import { type FlatPageLayoutFilterMaps } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter-maps.type';
import { type FlatPageLayoutFilterBindingMaps } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding-maps.type';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { type FlatPageLayoutWidgetMaps } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget-maps.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatPageLayoutMaps } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout-maps.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type FlatPermissionFlagMaps } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag-maps.type';
import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';
import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRoleTargetMaps } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target-maps.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatSkillMaps } from 'src/engine/metadata-modules/flat-skill/types/flat-skill-maps.type';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { type FlatViewFieldGroupMaps } from 'src/engine/metadata-modules/flat-view-field-group/types/flat-view-field-group-maps.type';
import { type FlatViewFieldGroup } from 'src/engine/metadata-modules/flat-view-field-group/types/flat-view-field-group.type';
import { type FlatViewFieldMaps } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field-maps.type';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatViewFilterGroupMaps } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group-maps.type';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilterMaps } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter-maps.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatViewGroupMaps } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group-maps.type';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type FlatViewSortMaps } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort-maps.type';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type FlatSearchFieldMetadataMaps } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata-maps.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';
import { type FlatFieldMetadataMaps } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-maps.type';
import { type FlatIndexMetadataMaps } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata-maps.type';
import { type FlatLogicFunctionMaps } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function-maps.type';
import { type FlatObjectMetadataMaps } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata-maps.type';
import { type FlatRoleMaps } from 'src/engine/metadata-modules/flat-role/types/flat-role-maps.type';
import { type FlatViewMaps } from 'src/engine/metadata-modules/flat-view/types/flat-view-maps.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FlatApplicationVariableMaps } from 'src/engine/metadata-modules/flat-application-variable/types/flat-application-variable-maps.type';
import { type FlatApplicationVariable } from 'src/engine/metadata-modules/flat-application-variable/types/flat-application-variable.type';
import { type FlatMcpServerMaps } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server-maps.type';
import { type FlatMcpServer } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server.type';
import { type FlatWebhookMaps } from 'src/engine/metadata-modules/flat-webhook/types/flat-webhook-maps.type';
import { type FlatWebhook } from 'src/engine/metadata-modules/flat-webhook/types/flat-webhook.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { type NavigationMenuItemEntity } from 'src/engine/metadata-modules/navigation-menu-item/entities/navigation-menu-item.entity';
import { type FlatRowLevelPermissionRuleMaps } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-rule-maps.type';
import { type FlatRowLevelPermissionRule } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-rule.type';
import { type UniversalFlatRowLevelPermissionRule } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-rule.type';
import {
  type FlatCreateRowLevelPermissionRuleAction,
  type FlatDeleteRowLevelPermissionRuleAction,
  type FlatUpdateRowLevelPermissionRuleAction,
  type UniversalCreateRowLevelPermissionRuleAction,
  type UniversalDeleteRowLevelPermissionRuleAction,
  type UniversalUpdateRowLevelPermissionRuleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/row-level-permission-rule/types/workspace-migration-row-level-permission-rule-action.type';
import { type FlatRowLevelPermissionPredicateGroupMaps } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate-group-maps.type';
import { type FlatRowLevelPermissionPredicateGroup } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate-group.type';
import { type FlatRowLevelPermissionPredicateMaps } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate-maps.type';
import { type FlatRowLevelPermissionPredicate } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate.type';
import { type UniversalFlatAgent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent.type';
import { type UniversalFlatCommandMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-command-menu-item.type';
import { type UniversalFlatConnectionProvider } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-connection-provider.type';
import { type UniversalFlatMessagingProvider } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-messaging-provider.type';
import { type UniversalFlatEventMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-event-metadata.type';
import { type UniversalFlatTimelineActivityType } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-timeline-activity-type.type';
import { type UniversalFlatFieldMetadataOption } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata-option.type';
import { type UniversalFlatRelatedRecordPath } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-related-record-path.type';
import { type UniversalFlatValidationRule } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-validation-rule.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatFieldPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-permission.type';
import { type UniversalFlatFrontComponent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-front-component.type';
import { type UniversalFlatIndexMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-index-metadata.type';
import { type UniversalFlatLogicFunction } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-logic-function.type';
import { type UniversalFlatNavigationMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-navigation-menu-item.type';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { type UniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout.type';
import { type UniversalFlatPermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-permission-flag.type';
import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';
import { type UniversalFlatRolePermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-permission-flag.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type UniversalFlatRowLevelPermissionPredicateGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate-group.type';
import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';
import { type UniversalFlatSkill } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-skill.type';
import { type UniversalFlatViewFieldGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field-group.type';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';
import { type UniversalFlatViewFilterGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter-group.type';
import { type UniversalFlatViewFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter.type';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';
import { type UniversalFlatViewSort } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-sort.type';
import { type UniversalFlatSearchFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-search-field-metadata.type';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';
import { type UniversalFlatApplicationVariable } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-application-variable.type';
import { type UniversalFlatMcpServer } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-mcp-server.type';
import { type UniversalFlatWebhook } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-webhook.type';
import {
  type FlatCreateAgentAction,
  type FlatDeleteAgentAction,
  type FlatUpdateAgentAction,
  type UniversalCreateAgentAction,
  type UniversalDeleteAgentAction,
  type UniversalUpdateAgentAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/agent/types/workspace-migration-agent-action.type';
import {
  type FlatCreateCommandMenuItemAction,
  type FlatDeleteCommandMenuItemAction,
  type FlatUpdateCommandMenuItemAction,
  type UniversalCreateCommandMenuItemAction,
  type UniversalDeleteCommandMenuItemAction,
  type UniversalUpdateCommandMenuItemAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/command-menu-item/types/workspace-migration-command-menu-item-action.type';
import {
  type FlatCreateConnectionProviderAction,
  type FlatDeleteConnectionProviderAction,
  type FlatUpdateConnectionProviderAction,
  type UniversalCreateConnectionProviderAction,
  type UniversalDeleteConnectionProviderAction,
  type UniversalUpdateConnectionProviderAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/connection-provider/types/workspace-migration-connection-provider-action.type';
import {
  type FlatCreateMessagingProviderAction,
  type FlatDeleteMessagingProviderAction,
  type FlatUpdateMessagingProviderAction,
  type UniversalCreateMessagingProviderAction,
  type UniversalDeleteMessagingProviderAction,
  type UniversalUpdateMessagingProviderAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/messaging-provider/types/workspace-migration-messaging-provider-action.type';
import {
  type FlatCreateEventMetadataAction,
  type FlatDeleteEventMetadataAction,
  type FlatUpdateEventMetadataAction,
  type UniversalCreateEventMetadataAction,
  type UniversalDeleteEventMetadataAction,
  type UniversalUpdateEventMetadataAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/event-metadata/types/workspace-migration-event-metadata-action.type';
import {
  type FlatCreateTimelineActivityTypeAction,
  type FlatDeleteTimelineActivityTypeAction,
  type FlatUpdateTimelineActivityTypeAction,
  type UniversalCreateTimelineActivityTypeAction,
  type UniversalDeleteTimelineActivityTypeAction,
  type UniversalUpdateTimelineActivityTypeAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/timeline-activity-type/types/workspace-migration-timeline-activity-type-action.type';
import {
  type FlatCreateFieldMetadataOptionAction,
  type FlatDeleteFieldMetadataOptionAction,
  type FlatUpdateFieldMetadataOptionAction,
  type UniversalCreateFieldMetadataOptionAction,
  type UniversalDeleteFieldMetadataOptionAction,
  type UniversalUpdateFieldMetadataOptionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field-metadata-option/types/workspace-migration-field-metadata-option-action.type';
import {
  type FlatCreateRelatedRecordPathAction,
  type FlatDeleteRelatedRecordPathAction,
  type FlatUpdateRelatedRecordPathAction,
  type UniversalCreateRelatedRecordPathAction,
  type UniversalDeleteRelatedRecordPathAction,
  type UniversalUpdateRelatedRecordPathAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/related-record-path/types/workspace-migration-related-record-path-action.type';
import {
  type FlatCreateValidationRuleAction,
  type FlatDeleteValidationRuleAction,
  type FlatUpdateValidationRuleAction,
  type UniversalCreateValidationRuleAction,
  type UniversalDeleteValidationRuleAction,
  type UniversalUpdateValidationRuleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/validation-rule/types/workspace-migration-validation-rule-action.type';
import {
  type FlatCreateFieldPermissionAction,
  type FlatDeleteFieldPermissionAction,
  type FlatUpdateFieldPermissionAction,
  type UniversalCreateFieldPermissionAction,
  type UniversalDeleteFieldPermissionAction,
  type UniversalUpdateFieldPermissionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field-permission/types/workspace-migration-field-permission-action.type';
import {
  type FlatCreateFieldAction,
  type FlatDeleteFieldAction,
  type FlatUpdateFieldAction,
  type UniversalCreateFieldAction,
  type UniversalDeleteFieldAction,
  type UniversalUpdateFieldAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import {
  type FlatCreateFrontComponentAction,
  type FlatDeleteFrontComponentAction,
  type FlatUpdateFrontComponentAction,
  type UniversalCreateFrontComponentAction,
  type UniversalDeleteFrontComponentAction,
  type UniversalUpdateFrontComponentAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/front-component/types/workspace-migration-front-component-action.type';
import {
  type FlatCreateIndexAction,
  type FlatDeleteIndexAction,
  type FlatUpdateIndexAction,
  type UniversalCreateIndexAction,
  type UniversalDeleteIndexAction,
  type UniversalUpdateIndexAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/index/types/workspace-migration-index-action.type';
import {
  type FlatCreateLogicFunctionAction,
  type FlatDeleteLogicFunctionAction,
  type FlatUpdateLogicFunctionAction,
  type UniversalCreateLogicFunctionAction,
  type UniversalDeleteLogicFunctionAction,
  type UniversalUpdateLogicFunctionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/logic-function/types/workspace-migration-logic-function-action.type';
import {
  type FlatCreateNavigationMenuItemAction,
  type FlatDeleteNavigationMenuItemAction,
  type FlatUpdateNavigationMenuItemAction,
  type UniversalCreateNavigationMenuItemAction,
  type UniversalDeleteNavigationMenuItemAction,
  type UniversalUpdateNavigationMenuItemAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/navigation-menu-item/types/workspace-migration-navigation-menu-item-action.type';
import {
  type FlatCreateObjectPermissionAction,
  type FlatDeleteObjectPermissionAction,
  type FlatUpdateObjectPermissionAction,
  type UniversalCreateObjectPermissionAction,
  type UniversalDeleteObjectPermissionAction,
  type UniversalUpdateObjectPermissionAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object-permission/types/workspace-migration-object-permission-action.type';
import {
  type FlatCreateObjectAction,
  type FlatDeleteObjectAction,
  type FlatUpdateObjectAction,
  type UniversalCreateObjectAction,
  type UniversalDeleteObjectAction,
  type UniversalUpdateObjectAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object/types/workspace-migration-object-action.type';
import {
  type FlatCreatePageLayoutTabAction,
  type FlatDeletePageLayoutTabAction,
  type FlatUpdatePageLayoutTabAction,
  type UniversalCreatePageLayoutTabAction,
  type UniversalDeletePageLayoutTabAction,
  type UniversalUpdatePageLayoutTabAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-tab/types/workspace-migration-page-layout-tab-action.type';
import {
  type FlatCreatePageLayoutFilterAction,
  type FlatDeletePageLayoutFilterAction,
  type FlatUpdatePageLayoutFilterAction,
  type UniversalCreatePageLayoutFilterAction,
  type UniversalDeletePageLayoutFilterAction,
  type UniversalUpdatePageLayoutFilterAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter/types/workspace-migration-page-layout-filter-action.type';
import {
  type FlatCreatePageLayoutFilterBindingAction,
  type FlatDeletePageLayoutFilterBindingAction,
  type FlatUpdatePageLayoutFilterBindingAction,
  type UniversalCreatePageLayoutFilterBindingAction,
  type UniversalDeletePageLayoutFilterBindingAction,
  type UniversalUpdatePageLayoutFilterBindingAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-filter-binding/types/workspace-migration-page-layout-filter-binding-action.type';
import {
  type FlatCreatePageLayoutWidgetAction,
  type FlatDeletePageLayoutWidgetAction,
  type FlatUpdatePageLayoutWidgetAction,
  type UniversalCreatePageLayoutWidgetAction,
  type UniversalDeletePageLayoutWidgetAction,
  type UniversalUpdatePageLayoutWidgetAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout-widget/types/workspace-migration-page-layout-widget-action.type';
import {
  type FlatCreatePageLayoutAction,
  type FlatDeletePageLayoutAction,
  type FlatUpdatePageLayoutAction,
  type UniversalCreatePageLayoutAction,
  type UniversalDeletePageLayoutAction,
  type UniversalUpdatePageLayoutAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/page-layout/types/workspace-migration-page-layout-action.type';
import {
  type FlatCreatePermissionFlagAction,
  type FlatDeletePermissionFlagAction,
  type FlatUpdatePermissionFlagAction,
  type UniversalCreatePermissionFlagAction,
  type UniversalDeletePermissionFlagAction,
  type UniversalUpdatePermissionFlagAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/permission-flag/types/workspace-migration-permission-flag-action.type';
import {
  type FlatCreateRoleApplicationAction,
  type FlatDeleteRoleApplicationAction,
  type FlatUpdateRoleApplicationAction,
  type UniversalCreateRoleApplicationAction,
  type UniversalDeleteRoleApplicationAction,
  type UniversalUpdateRoleApplicationAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-application/types/workspace-migration-role-application-action.type';
import {
  type FlatCreateRolePermissionFlagAction,
  type FlatDeleteRolePermissionFlagAction,
  type FlatUpdateRolePermissionFlagAction,
  type UniversalCreateRolePermissionFlagAction,
  type UniversalDeleteRolePermissionFlagAction,
  type UniversalUpdateRolePermissionFlagAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-permission-flag/types/workspace-migration-role-permission-flag-action.type';
import {
  type FlatCreateRoleTargetAction,
  type FlatDeleteRoleTargetAction,
  type FlatUpdateRoleTargetAction,
  type UniversalCreateRoleTargetAction,
  type UniversalDeleteRoleTargetAction,
  type UniversalUpdateRoleTargetAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role-target/types/workspace-migration-role-target-action.type';
import {
  type FlatCreateRoleAction,
  type FlatDeleteRoleAction,
  type FlatUpdateRoleAction,
  type UniversalCreateRoleAction,
  type UniversalDeleteRoleAction,
  type UniversalUpdateRoleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/role/types/workspace-migration-role-action.type';
import {
  type FlatCreateRowLevelPermissionPredicateGroupAction,
  type FlatDeleteRowLevelPermissionPredicateGroupAction,
  type FlatUpdateRowLevelPermissionPredicateGroupAction,
  type UniversalCreateRowLevelPermissionPredicateGroupAction,
  type UniversalDeleteRowLevelPermissionPredicateGroupAction,
  type UniversalUpdateRowLevelPermissionPredicateGroupAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/row-level-permission-predicate-group/types/workspace-migration-row-level-permission-predicate-group-action.type';
import {
  type FlatCreateRowLevelPermissionPredicateAction,
  type FlatDeleteRowLevelPermissionPredicateAction,
  type FlatUpdateRowLevelPermissionPredicateAction,
  type UniversalCreateRowLevelPermissionPredicateAction,
  type UniversalDeleteRowLevelPermissionPredicateAction,
  type UniversalUpdateRowLevelPermissionPredicateAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/row-level-permission-predicate/types/workspace-migration-row-level-permission-predicate-action.type';
import {
  type FlatCreateSkillAction,
  type FlatDeleteSkillAction,
  type FlatUpdateSkillAction,
  type UniversalCreateSkillAction,
  type UniversalDeleteSkillAction,
  type UniversalUpdateSkillAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/skill/types/workspace-migration-skill-action.type';
import {
  type FlatCreateViewFieldGroupAction,
  type FlatDeleteViewFieldGroupAction,
  type FlatUpdateViewFieldGroupAction,
  type UniversalCreateViewFieldGroupAction,
  type UniversalDeleteViewFieldGroupAction,
  type UniversalUpdateViewFieldGroupAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field-group/types/workspace-migration-view-field-group-action.type';
import {
  type FlatCreateViewFieldAction,
  type FlatDeleteViewFieldAction,
  type FlatUpdateViewFieldAction,
  type UniversalCreateViewFieldAction,
  type UniversalDeleteViewFieldAction,
  type UniversalUpdateViewFieldAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-field/types/workspace-migration-view-field-action.type';
import {
  type FlatCreateViewFilterGroupAction,
  type FlatDeleteViewFilterGroupAction,
  type FlatUpdateViewFilterGroupAction,
  type UniversalCreateViewFilterGroupAction,
  type UniversalDeleteViewFilterGroupAction,
  type UniversalUpdateViewFilterGroupAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-filter-group/types/workspace-migration-view-filter-group-action.type';
import {
  type FlatCreateViewFilterAction,
  type FlatDeleteViewFilterAction,
  type FlatUpdateViewFilterAction,
  type UniversalCreateViewFilterAction,
  type UniversalDeleteViewFilterAction,
  type UniversalUpdateViewFilterAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-filter/types/workspace-migration-view-filter-action.type';
import {
  type FlatCreateViewGroupAction,
  type FlatDeleteViewGroupAction,
  type FlatUpdateViewGroupAction,
  type UniversalCreateViewGroupAction,
  type UniversalDeleteViewGroupAction,
  type UniversalUpdateViewGroupAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-group/types/workspace-migration-view-group-action.type';
import {
  type FlatCreateViewSortAction,
  type FlatDeleteViewSortAction,
  type FlatUpdateViewSortAction,
  type UniversalCreateViewSortAction,
  type UniversalDeleteViewSortAction,
  type UniversalUpdateViewSortAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view-sort/types/workspace-migration-view-sort-action.type';
import {
  type FlatCreateViewAction,
  type FlatDeleteViewAction,
  type FlatUpdateViewAction,
  type UniversalCreateViewAction,
  type UniversalDeleteViewAction,
  type UniversalUpdateViewAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/view/types/workspace-migration-view-action.type';
import {
  type FlatCreateApplicationVariableAction,
  type FlatDeleteApplicationVariableAction,
  type FlatUpdateApplicationVariableAction,
  type UniversalCreateApplicationVariableAction,
  type UniversalDeleteApplicationVariableAction,
  type UniversalUpdateApplicationVariableAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/application-variable/types/workspace-migration-application-variable-action.type';
import {
  type FlatCreateWebhookAction,
  type FlatDeleteWebhookAction,
  type FlatUpdateWebhookAction,
  type UniversalCreateWebhookAction,
  type UniversalDeleteWebhookAction,
  type UniversalUpdateWebhookAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/webhook/types/workspace-migration-webhook-action.type';
import {
  type FlatCreateMcpServerAction,
  type FlatDeleteMcpServerAction,
  type FlatUpdateMcpServerAction,
  type UniversalCreateMcpServerAction,
  type UniversalDeleteMcpServerAction,
  type UniversalUpdateMcpServerAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/mcp-server/types/workspace-migration-mcp-server-action.type';
import {
  type FlatCreateSearchFieldMetadataAction,
  type FlatDeleteSearchFieldMetadataAction,
  type FlatUpdateSearchFieldMetadataAction,
  type UniversalCreateSearchFieldMetadataAction,
  type UniversalDeleteSearchFieldMetadataAction,
  type UniversalUpdateSearchFieldMetadataAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/search-field-metadata/types/workspace-migration-search-field-metadata-action.type';
import { type FlatInboxChannelMaps } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel-maps.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type UniversalFlatInboxChannel } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel.type';
import {
  type FlatCreateInboxChannelAction,
  type FlatDeleteInboxChannelAction,
  type FlatUpdateInboxChannelAction,
  type UniversalCreateInboxChannelAction,
  type UniversalDeleteInboxChannelAction,
  type UniversalUpdateInboxChannelAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel/types/workspace-migration-inbox-channel-action.type';
import { type FlatInboxChannelRoleMaps } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role-maps.type';
import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type UniversalFlatInboxChannelRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel-role.type';
import {
  type FlatCreateInboxChannelRoleAction,
  type FlatDeleteInboxChannelRoleAction,
  type FlatUpdateInboxChannelRoleAction,
  type UniversalCreateInboxChannelRoleAction,
  type UniversalDeleteInboxChannelRoleAction,
  type UniversalUpdateInboxChannelRoleAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/inbox-channel-role/types/workspace-migration-inbox-channel-role-action.type';
import { type FlatSettingsMenuItemMaps } from 'src/engine/metadata-modules/flat-settings-menu-item/types/flat-settings-menu-item-maps.type';
import { type FlatSettingsMenuItem } from 'src/engine/metadata-modules/flat-settings-menu-item/types/flat-settings-menu-item.type';
import { type UniversalFlatSettingsMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-settings-menu-item.type';
import {
  type FlatCreateSettingsMenuItemAction,
  type FlatDeleteSettingsMenuItemAction,
  type FlatUpdateSettingsMenuItemAction,
  type UniversalCreateSettingsMenuItemAction,
  type UniversalDeleteSettingsMenuItemAction,
  type UniversalUpdateSettingsMenuItemAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/settings-menu-item/types/workspace-migration-settings-menu-item-action.type';

export type AllFlatEntityTypesByMetadataName = {
  fieldMetadata: {
    flatEntityMaps: FlatFieldMetadataMaps;
    universalActions: {
      create: UniversalCreateFieldAction;
      update: UniversalUpdateFieldAction;
      delete: UniversalDeleteFieldAction;
    };
    flatActions: {
      create: FlatCreateFieldAction;
      update: FlatUpdateFieldAction;
      delete: FlatDeleteFieldAction;
    };
    flatEntity: FlatFieldMetadata;
    universalFlatEntity: UniversalFlatFieldMetadata;
    entity: MetadataEntity<'fieldMetadata'>;
  };
  objectMetadata: {
    flatEntityMaps: FlatObjectMetadataMaps;
    universalActions: {
      create: UniversalCreateObjectAction;
      update: UniversalUpdateObjectAction;
      delete: UniversalDeleteObjectAction;
    };
    flatActions: {
      create: FlatCreateObjectAction;
      update: FlatUpdateObjectAction;
      delete: FlatDeleteObjectAction;
    };
    flatEntity: FlatObjectMetadata;
    universalFlatEntity: UniversalFlatObjectMetadata;
    entity: MetadataEntity<'objectMetadata'>;
  };
  view: {
    flatEntityMaps: FlatViewMaps;
    universalActions: {
      create: UniversalCreateViewAction;
      update: UniversalUpdateViewAction;
      delete: UniversalDeleteViewAction;
    };
    flatActions: {
      create: FlatCreateViewAction;
      update: FlatUpdateViewAction;
      delete: FlatDeleteViewAction;
    };
    flatEntity: FlatView;
    universalFlatEntity: UniversalFlatView;
    entity: MetadataEntity<'view'>;
  };
  viewField: {
    flatEntityMaps: FlatViewFieldMaps;
    universalActions: {
      create: UniversalCreateViewFieldAction;
      update: UniversalUpdateViewFieldAction;
      delete: UniversalDeleteViewFieldAction;
    };
    flatActions: {
      create: FlatCreateViewFieldAction;
      update: FlatUpdateViewFieldAction;
      delete: FlatDeleteViewFieldAction;
    };
    flatEntity: FlatViewField;
    universalFlatEntity: UniversalFlatViewField;
    entity: MetadataEntity<'viewField'>;
  };
  viewFieldGroup: {
    flatEntityMaps: FlatViewFieldGroupMaps;
    universalActions: {
      create: UniversalCreateViewFieldGroupAction;
      update: UniversalUpdateViewFieldGroupAction;
      delete: UniversalDeleteViewFieldGroupAction;
    };
    flatActions: {
      create: FlatCreateViewFieldGroupAction;
      update: FlatUpdateViewFieldGroupAction;
      delete: FlatDeleteViewFieldGroupAction;
    };
    flatEntity: FlatViewFieldGroup;
    universalFlatEntity: UniversalFlatViewFieldGroup;
    entity: MetadataEntity<'viewFieldGroup'>;
  };
  viewGroup: {
    flatEntityMaps: FlatViewGroupMaps;
    universalActions: {
      create: UniversalCreateViewGroupAction;
      update: UniversalUpdateViewGroupAction;
      delete: UniversalDeleteViewGroupAction;
    };
    flatActions: {
      create: FlatCreateViewGroupAction;
      update: FlatUpdateViewGroupAction;
      delete: FlatDeleteViewGroupAction;
    };
    flatEntity: FlatViewGroup;
    universalFlatEntity: UniversalFlatViewGroup;
    entity: MetadataEntity<'viewGroup'>;
  };
  viewSort: {
    flatEntityMaps: FlatViewSortMaps;
    universalActions: {
      create: UniversalCreateViewSortAction;
      update: UniversalUpdateViewSortAction;
      delete: UniversalDeleteViewSortAction;
    };
    flatActions: {
      create: FlatCreateViewSortAction;
      update: FlatUpdateViewSortAction;
      delete: FlatDeleteViewSortAction;
    };
    flatEntity: FlatViewSort;
    universalFlatEntity: UniversalFlatViewSort;
    entity: MetadataEntity<'viewSort'>;
  };
  rowLevelPermissionPredicate: {
    flatEntityMaps: FlatRowLevelPermissionPredicateMaps;
    universalActions: {
      create: UniversalCreateRowLevelPermissionPredicateAction;
      update: UniversalUpdateRowLevelPermissionPredicateAction;
      delete: UniversalDeleteRowLevelPermissionPredicateAction;
    };
    flatActions: {
      create: FlatCreateRowLevelPermissionPredicateAction;
      update: FlatUpdateRowLevelPermissionPredicateAction;
      delete: FlatDeleteRowLevelPermissionPredicateAction;
    };
    flatEntity: FlatRowLevelPermissionPredicate;
    universalFlatEntity: UniversalFlatRowLevelPermissionPredicate;
    entity: MetadataEntity<'rowLevelPermissionPredicate'>;
  };
  rowLevelPermissionPredicateGroup: {
    flatEntityMaps: FlatRowLevelPermissionPredicateGroupMaps;
    universalActions: {
      create: UniversalCreateRowLevelPermissionPredicateGroupAction;
      update: UniversalUpdateRowLevelPermissionPredicateGroupAction;
      delete: UniversalDeleteRowLevelPermissionPredicateGroupAction;
    };
    flatActions: {
      create: FlatCreateRowLevelPermissionPredicateGroupAction;
      update: FlatUpdateRowLevelPermissionPredicateGroupAction;
      delete: FlatDeleteRowLevelPermissionPredicateGroupAction;
    };
    flatEntity: FlatRowLevelPermissionPredicateGroup;
    universalFlatEntity: UniversalFlatRowLevelPermissionPredicateGroup;
    entity: MetadataEntity<'rowLevelPermissionPredicateGroup'>;
  };
  rowLevelPermissionRule: {
    flatEntityMaps: FlatRowLevelPermissionRuleMaps;
    universalActions: {
      create: UniversalCreateRowLevelPermissionRuleAction;
      update: UniversalUpdateRowLevelPermissionRuleAction;
      delete: UniversalDeleteRowLevelPermissionRuleAction;
    };
    flatActions: {
      create: FlatCreateRowLevelPermissionRuleAction;
      update: FlatUpdateRowLevelPermissionRuleAction;
      delete: FlatDeleteRowLevelPermissionRuleAction;
    };
    flatEntity: FlatRowLevelPermissionRule;
    universalFlatEntity: UniversalFlatRowLevelPermissionRule;
    entity: MetadataEntity<'rowLevelPermissionRule'>;
  };
  viewFilterGroup: {
    flatEntityMaps: FlatViewFilterGroupMaps;
    universalActions: {
      create: UniversalCreateViewFilterGroupAction;
      update: UniversalUpdateViewFilterGroupAction;
      delete: UniversalDeleteViewFilterGroupAction;
    };
    flatActions: {
      create: FlatCreateViewFilterGroupAction;
      update: FlatUpdateViewFilterGroupAction;
      delete: FlatDeleteViewFilterGroupAction;
    };
    flatEntity: FlatViewFilterGroup;
    universalFlatEntity: UniversalFlatViewFilterGroup;
    entity: MetadataEntity<'viewFilterGroup'>;
  };
  index: {
    flatEntityMaps: FlatIndexMetadataMaps;
    universalActions: {
      create: UniversalCreateIndexAction;
      update: UniversalUpdateIndexAction;
      delete: UniversalDeleteIndexAction;
    };
    flatActions: {
      create: FlatCreateIndexAction;
      update: FlatUpdateIndexAction;
      delete: FlatDeleteIndexAction;
    };
    flatEntity: FlatIndexMetadata;
    universalFlatEntity: UniversalFlatIndexMetadata;
    entity: MetadataEntity<'index'>;
  };
  logicFunction: {
    flatEntityMaps: FlatLogicFunctionMaps;
    universalActions: {
      create: UniversalCreateLogicFunctionAction;
      update: UniversalUpdateLogicFunctionAction;
      delete: UniversalDeleteLogicFunctionAction;
    };
    flatActions: {
      create: FlatCreateLogicFunctionAction;
      update: FlatUpdateLogicFunctionAction;
      delete: FlatDeleteLogicFunctionAction;
    };
    flatEntity: FlatLogicFunction;
    universalFlatEntity: UniversalFlatLogicFunction;
    entity: MetadataEntity<'logicFunction'>;
  };
  viewFilter: {
    flatEntityMaps: FlatViewFilterMaps;
    universalActions: {
      create: UniversalCreateViewFilterAction;
      update: UniversalUpdateViewFilterAction;
      delete: UniversalDeleteViewFilterAction;
    };
    flatActions: {
      create: FlatCreateViewFilterAction;
      update: FlatUpdateViewFilterAction;
      delete: FlatDeleteViewFilterAction;
    };
    flatEntity: FlatViewFilter;
    universalFlatEntity: UniversalFlatViewFilter;
    entity: MetadataEntity<'viewFilter'>;
  };
  role: {
    flatEntityMaps: FlatRoleMaps;
    universalActions: {
      create: UniversalCreateRoleAction;
      update: UniversalUpdateRoleAction;
      delete: UniversalDeleteRoleAction;
    };
    flatActions: {
      create: FlatCreateRoleAction;
      update: FlatUpdateRoleAction;
      delete: FlatDeleteRoleAction;
    };
    flatEntity: FlatRole;
    universalFlatEntity: UniversalFlatRole;
    entity: MetadataEntity<'role'>;
  };
  roleTarget: {
    flatEntityMaps: FlatRoleTargetMaps;
    universalActions: {
      create: UniversalCreateRoleTargetAction;
      update: UniversalUpdateRoleTargetAction;
      delete: UniversalDeleteRoleTargetAction;
    };
    flatActions: {
      create: FlatCreateRoleTargetAction;
      update: FlatUpdateRoleTargetAction;
      delete: FlatDeleteRoleTargetAction;
    };
    flatEntity: FlatRoleTarget;
    universalFlatEntity: UniversalFlatRoleTarget;
    entity: MetadataEntity<'roleTarget'>;
  };
  agent: {
    flatEntityMaps: FlatAgentMaps;
    universalActions: {
      create: UniversalCreateAgentAction;
      update: UniversalUpdateAgentAction;
      delete: UniversalDeleteAgentAction;
    };
    flatActions: {
      create: FlatCreateAgentAction;
      update: FlatUpdateAgentAction;
      delete: FlatDeleteAgentAction;
    };
    flatEntity: FlatAgent;
    universalFlatEntity: UniversalFlatAgent;
    entity: MetadataEntity<'agent'>;
  };
  skill: {
    flatEntityMaps: FlatSkillMaps;
    universalActions: {
      create: UniversalCreateSkillAction;
      update: UniversalUpdateSkillAction;
      delete: UniversalDeleteSkillAction;
    };
    flatActions: {
      create: FlatCreateSkillAction;
      update: FlatUpdateSkillAction;
      delete: FlatDeleteSkillAction;
    };
    flatEntity: FlatSkill;
    universalFlatEntity: UniversalFlatSkill;
    entity: MetadataEntity<'skill'>;
  };
  commandMenuItem: {
    flatEntityMaps: FlatCommandMenuItemMaps;
    universalActions: {
      create: UniversalCreateCommandMenuItemAction;
      update: UniversalUpdateCommandMenuItemAction;
      delete: UniversalDeleteCommandMenuItemAction;
    };
    flatActions: {
      create: FlatCreateCommandMenuItemAction;
      update: FlatUpdateCommandMenuItemAction;
      delete: FlatDeleteCommandMenuItemAction;
    };
    flatEntity: FlatCommandMenuItem;
    universalFlatEntity: UniversalFlatCommandMenuItem;
    entity: MetadataEntity<'commandMenuItem'>;
  };
  navigationMenuItem: {
    flatEntityMaps: FlatNavigationMenuItemMaps;
    universalActions: {
      create: UniversalCreateNavigationMenuItemAction;
      update: UniversalUpdateNavigationMenuItemAction;
      delete: UniversalDeleteNavigationMenuItemAction;
    };
    flatActions: {
      create: FlatCreateNavigationMenuItemAction;
      update: FlatUpdateNavigationMenuItemAction;
      delete: FlatDeleteNavigationMenuItemAction;
    };
    flatEntity: FlatNavigationMenuItem;
    universalFlatEntity: UniversalFlatNavigationMenuItem;
    entity: NavigationMenuItemEntity;
  };
  rolePermissionFlag: {
    flatEntityMaps: FlatRolePermissionFlagMaps;
    universalActions: {
      create: UniversalCreateRolePermissionFlagAction;
      update: UniversalUpdateRolePermissionFlagAction;
      delete: UniversalDeleteRolePermissionFlagAction;
    };
    flatActions: {
      create: FlatCreateRolePermissionFlagAction;
      update: FlatUpdateRolePermissionFlagAction;
      delete: FlatDeleteRolePermissionFlagAction;
    };
    flatEntity: FlatRolePermissionFlag;
    universalFlatEntity: UniversalFlatRolePermissionFlag;
    entity: MetadataEntity<'rolePermissionFlag'>;
  };
  roleApplication: {
    flatEntityMaps: FlatRoleApplicationMaps;
    universalActions: {
      create: UniversalCreateRoleApplicationAction;
      update: UniversalUpdateRoleApplicationAction;
      delete: UniversalDeleteRoleApplicationAction;
    };
    flatActions: {
      create: FlatCreateRoleApplicationAction;
      update: FlatUpdateRoleApplicationAction;
      delete: FlatDeleteRoleApplicationAction;
    };
    flatEntity: FlatRoleApplication;
    universalFlatEntity: UniversalFlatRoleApplication;
    entity: MetadataEntity<'roleApplication'>;
  };
  permissionFlag: {
    flatEntityMaps: FlatPermissionFlagMaps;
    universalActions: {
      create: UniversalCreatePermissionFlagAction;
      update: UniversalUpdatePermissionFlagAction;
      delete: UniversalDeletePermissionFlagAction;
    };
    flatActions: {
      create: FlatCreatePermissionFlagAction;
      update: FlatUpdatePermissionFlagAction;
      delete: FlatDeletePermissionFlagAction;
    };
    flatEntity: FlatPermissionFlag;
    universalFlatEntity: UniversalFlatPermissionFlag;
    entity: MetadataEntity<'permissionFlag'>;
  };
  objectPermission: {
    flatEntityMaps: FlatObjectPermissionMaps;
    universalActions: {
      create: UniversalCreateObjectPermissionAction;
      update: UniversalUpdateObjectPermissionAction;
      delete: UniversalDeleteObjectPermissionAction;
    };
    flatActions: {
      create: FlatCreateObjectPermissionAction;
      update: FlatUpdateObjectPermissionAction;
      delete: FlatDeleteObjectPermissionAction;
    };
    flatEntity: FlatObjectPermission;
    universalFlatEntity: UniversalFlatObjectPermission;
    entity: MetadataEntity<'objectPermission'>;
  };
  fieldPermission: {
    flatEntityMaps: FlatFieldPermissionMaps;
    universalActions: {
      create: UniversalCreateFieldPermissionAction;
      update: UniversalUpdateFieldPermissionAction;
      delete: UniversalDeleteFieldPermissionAction;
    };
    flatActions: {
      create: FlatCreateFieldPermissionAction;
      update: FlatUpdateFieldPermissionAction;
      delete: FlatDeleteFieldPermissionAction;
    };
    flatEntity: FlatFieldPermission;
    universalFlatEntity: UniversalFlatFieldPermission;
    entity: MetadataEntity<'fieldPermission'>;
  };
  pageLayout: {
    flatEntityMaps: FlatPageLayoutMaps;
    universalActions: {
      create: UniversalCreatePageLayoutAction;
      update: UniversalUpdatePageLayoutAction;
      delete: UniversalDeletePageLayoutAction;
    };
    flatActions: {
      create: FlatCreatePageLayoutAction;
      update: FlatUpdatePageLayoutAction;
      delete: FlatDeletePageLayoutAction;
    };
    flatEntity: FlatPageLayout;
    universalFlatEntity: UniversalFlatPageLayout;
    entity: MetadataEntity<'pageLayout'>;
  };
  pageLayoutWidget: {
    flatEntityMaps: FlatPageLayoutWidgetMaps;
    universalActions: {
      create: UniversalCreatePageLayoutWidgetAction;
      update: UniversalUpdatePageLayoutWidgetAction;
      delete: UniversalDeletePageLayoutWidgetAction;
    };
    flatActions: {
      create: FlatCreatePageLayoutWidgetAction;
      update: FlatUpdatePageLayoutWidgetAction;
      delete: FlatDeletePageLayoutWidgetAction;
    };
    flatEntity: FlatPageLayoutWidget;
    universalFlatEntity: UniversalFlatPageLayoutWidget;
    entity: MetadataEntity<'pageLayoutWidget'>;
  };
  pageLayoutTab: {
    flatEntityMaps: FlatPageLayoutTabMaps;
    universalActions: {
      create: UniversalCreatePageLayoutTabAction;
      update: UniversalUpdatePageLayoutTabAction;
      delete: UniversalDeletePageLayoutTabAction;
    };
    flatActions: {
      create: FlatCreatePageLayoutTabAction;
      update: FlatUpdatePageLayoutTabAction;
      delete: FlatDeletePageLayoutTabAction;
    };
    flatEntity: FlatPageLayoutTab;
    universalFlatEntity: UniversalFlatPageLayoutTab;
    entity: MetadataEntity<'pageLayoutTab'>;
  };
  pageLayoutFilter: {
    flatEntityMaps: FlatPageLayoutFilterMaps;
    universalActions: {
      create: UniversalCreatePageLayoutFilterAction;
      update: UniversalUpdatePageLayoutFilterAction;
      delete: UniversalDeletePageLayoutFilterAction;
    };
    flatActions: {
      create: FlatCreatePageLayoutFilterAction;
      update: FlatUpdatePageLayoutFilterAction;
      delete: FlatDeletePageLayoutFilterAction;
    };
    flatEntity: FlatPageLayoutFilter;
    universalFlatEntity: UniversalFlatPageLayoutFilter;
    entity: MetadataEntity<'pageLayoutFilter'>;
  };
  pageLayoutFilterBinding: {
    flatEntityMaps: FlatPageLayoutFilterBindingMaps;
    universalActions: {
      create: UniversalCreatePageLayoutFilterBindingAction;
      update: UniversalUpdatePageLayoutFilterBindingAction;
      delete: UniversalDeletePageLayoutFilterBindingAction;
    };
    flatActions: {
      create: FlatCreatePageLayoutFilterBindingAction;
      update: FlatUpdatePageLayoutFilterBindingAction;
      delete: FlatDeletePageLayoutFilterBindingAction;
    };
    flatEntity: FlatPageLayoutFilterBinding;
    universalFlatEntity: UniversalFlatPageLayoutFilterBinding;
    entity: MetadataEntity<'pageLayoutFilterBinding'>;
  };
  frontComponent: {
    flatEntityMaps: FlatFrontComponentMaps;
    universalActions: {
      create: UniversalCreateFrontComponentAction;
      update: UniversalUpdateFrontComponentAction;
      delete: UniversalDeleteFrontComponentAction;
    };
    flatActions: {
      create: FlatCreateFrontComponentAction;
      update: FlatUpdateFrontComponentAction;
      delete: FlatDeleteFrontComponentAction;
    };
    flatEntity: FlatFrontComponent;
    universalFlatEntity: UniversalFlatFrontComponent;
    entity: MetadataEntity<'frontComponent'>;
  };
  webhook: {
    flatEntityMaps: FlatWebhookMaps;
    universalActions: {
      create: UniversalCreateWebhookAction;
      update: UniversalUpdateWebhookAction;
      delete: UniversalDeleteWebhookAction;
    };
    flatActions: {
      create: FlatCreateWebhookAction;
      update: FlatUpdateWebhookAction;
      delete: FlatDeleteWebhookAction;
    };
    flatEntity: FlatWebhook;
    universalFlatEntity: UniversalFlatWebhook;
    entity: MetadataEntity<'webhook'>;
  };
  mcpServer: {
    flatEntityMaps: FlatMcpServerMaps;
    universalActions: {
      create: UniversalCreateMcpServerAction;
      update: UniversalUpdateMcpServerAction;
      delete: UniversalDeleteMcpServerAction;
    };
    flatActions: {
      create: FlatCreateMcpServerAction;
      update: FlatUpdateMcpServerAction;
      delete: FlatDeleteMcpServerAction;
    };
    flatEntity: FlatMcpServer;
    universalFlatEntity: UniversalFlatMcpServer;
    entity: MetadataEntity<'mcpServer'>;
  };
  applicationVariable: {
    flatEntityMaps: FlatApplicationVariableMaps;
    universalActions: {
      create: UniversalCreateApplicationVariableAction;
      update: UniversalUpdateApplicationVariableAction;
      delete: UniversalDeleteApplicationVariableAction;
    };
    flatActions: {
      create: FlatCreateApplicationVariableAction;
      update: FlatUpdateApplicationVariableAction;
      delete: FlatDeleteApplicationVariableAction;
    };
    flatEntity: FlatApplicationVariable;
    universalFlatEntity: UniversalFlatApplicationVariable;
    entity: MetadataEntity<'applicationVariable'>;
  };
  connectionProvider: {
    flatEntityMaps: FlatConnectionProviderMaps;
    universalActions: {
      create: UniversalCreateConnectionProviderAction;
      update: UniversalUpdateConnectionProviderAction;
      delete: UniversalDeleteConnectionProviderAction;
    };
    flatActions: {
      create: FlatCreateConnectionProviderAction;
      update: FlatUpdateConnectionProviderAction;
      delete: FlatDeleteConnectionProviderAction;
    };
    flatEntity: FlatConnectionProvider;
    universalFlatEntity: UniversalFlatConnectionProvider;
    entity: MetadataEntity<'connectionProvider'>;
  };
  messagingProvider: {
    flatEntityMaps: FlatMessagingProviderMaps;
    universalActions: {
      create: UniversalCreateMessagingProviderAction;
      update: UniversalUpdateMessagingProviderAction;
      delete: UniversalDeleteMessagingProviderAction;
    };
    flatActions: {
      create: FlatCreateMessagingProviderAction;
      update: FlatUpdateMessagingProviderAction;
      delete: FlatDeleteMessagingProviderAction;
    };
    flatEntity: FlatMessagingProvider;
    universalFlatEntity: UniversalFlatMessagingProvider;
    entity: MetadataEntity<'messagingProvider'>;
  };
  eventMetadata: {
    flatEntityMaps: FlatEventMetadataMaps;
    universalActions: {
      create: UniversalCreateEventMetadataAction;
      update: UniversalUpdateEventMetadataAction;
      delete: UniversalDeleteEventMetadataAction;
    };
    flatActions: {
      create: FlatCreateEventMetadataAction;
      update: FlatUpdateEventMetadataAction;
      delete: FlatDeleteEventMetadataAction;
    };
    flatEntity: FlatEventMetadata;
    universalFlatEntity: UniversalFlatEventMetadata;
    entity: MetadataEntity<'eventMetadata'>;
  };
  trigger: {
    flatEntityMaps: FlatTriggerMaps;
    universalActions: {
      create: UniversalCreateTriggerAction;
      update: UniversalUpdateTriggerAction;
      delete: UniversalDeleteTriggerAction;
    };
    flatActions: {
      create: FlatCreateTriggerAction;
      update: FlatUpdateTriggerAction;
      delete: FlatDeleteTriggerAction;
    };
    flatEntity: FlatTrigger;
    universalFlatEntity: UniversalFlatTrigger;
    entity: MetadataEntity<'trigger'>;
  };
  searchFieldMetadata: {
    flatEntityMaps: FlatSearchFieldMetadataMaps;
    universalActions: {
      create: UniversalCreateSearchFieldMetadataAction;
      update: UniversalUpdateSearchFieldMetadataAction;
      delete: UniversalDeleteSearchFieldMetadataAction;
    };
    flatActions: {
      create: FlatCreateSearchFieldMetadataAction;
      update: FlatUpdateSearchFieldMetadataAction;
      delete: FlatDeleteSearchFieldMetadataAction;
    };
    flatEntity: FlatSearchFieldMetadata;
    universalFlatEntity: UniversalFlatSearchFieldMetadata;
    entity: MetadataEntity<'searchFieldMetadata'>;
  };
  timelineActivityType: {
    flatEntityMaps: FlatTimelineActivityTypeMaps;
    universalActions: {
      create: UniversalCreateTimelineActivityTypeAction;
      update: UniversalUpdateTimelineActivityTypeAction;
      delete: UniversalDeleteTimelineActivityTypeAction;
    };
    flatActions: {
      create: FlatCreateTimelineActivityTypeAction;
      update: FlatUpdateTimelineActivityTypeAction;
      delete: FlatDeleteTimelineActivityTypeAction;
    };
    flatEntity: FlatTimelineActivityType;
    universalFlatEntity: UniversalFlatTimelineActivityType;
    entity: MetadataEntity<'timelineActivityType'>;
  };
  agentChatChannel: {
    flatEntityMaps: FlatInboxChannelMaps;
    universalActions: {
      create: UniversalCreateInboxChannelAction;
      update: UniversalUpdateInboxChannelAction;
      delete: UniversalDeleteInboxChannelAction;
    };
    flatActions: {
      create: FlatCreateInboxChannelAction;
      update: FlatUpdateInboxChannelAction;
      delete: FlatDeleteInboxChannelAction;
    };
    flatEntity: FlatInboxChannel;
    universalFlatEntity: UniversalFlatInboxChannel;
    entity: MetadataEntity<'agentChatChannel'>;
  };
  agentChatChannelRole: {
    flatEntityMaps: FlatInboxChannelRoleMaps;
    universalActions: {
      create: UniversalCreateInboxChannelRoleAction;
      update: UniversalUpdateInboxChannelRoleAction;
      delete: UniversalDeleteInboxChannelRoleAction;
    };
    flatActions: {
      create: FlatCreateInboxChannelRoleAction;
      update: FlatUpdateInboxChannelRoleAction;
      delete: FlatDeleteInboxChannelRoleAction;
    };
    flatEntity: FlatInboxChannelRole;
    universalFlatEntity: UniversalFlatInboxChannelRole;
    entity: MetadataEntity<'agentChatChannelRole'>;
  };
  settingsMenuItem: {
    flatEntityMaps: FlatSettingsMenuItemMaps;
    universalActions: {
      create: UniversalCreateSettingsMenuItemAction;
      update: UniversalUpdateSettingsMenuItemAction;
      delete: UniversalDeleteSettingsMenuItemAction;
    };
    flatActions: {
      create: FlatCreateSettingsMenuItemAction;
      update: FlatUpdateSettingsMenuItemAction;
      delete: FlatDeleteSettingsMenuItemAction;
    };
    flatEntity: FlatSettingsMenuItem;
    universalFlatEntity: UniversalFlatSettingsMenuItem;
    entity: MetadataEntity<'settingsMenuItem'>;
  };
  fieldMetadataOption: {
    flatEntityMaps: FlatFieldMetadataOptionMaps;
    universalActions: {
      create: UniversalCreateFieldMetadataOptionAction;
      update: UniversalUpdateFieldMetadataOptionAction;
      delete: UniversalDeleteFieldMetadataOptionAction;
    };
    flatActions: {
      create: FlatCreateFieldMetadataOptionAction;
      update: FlatUpdateFieldMetadataOptionAction;
      delete: FlatDeleteFieldMetadataOptionAction;
    };
    flatEntity: FlatFieldMetadataOption;
    universalFlatEntity: UniversalFlatFieldMetadataOption;
    entity: MetadataEntity<'fieldMetadataOption'>;
  };
  relatedRecordPath: {
    flatEntityMaps: FlatRelatedRecordPathMaps;
    universalActions: {
      create: UniversalCreateRelatedRecordPathAction;
      update: UniversalUpdateRelatedRecordPathAction;
      delete: UniversalDeleteRelatedRecordPathAction;
    };
    flatActions: {
      create: FlatCreateRelatedRecordPathAction;
      update: FlatUpdateRelatedRecordPathAction;
      delete: FlatDeleteRelatedRecordPathAction;
    };
    flatEntity: FlatRelatedRecordPath;
    universalFlatEntity: UniversalFlatRelatedRecordPath;
    entity: MetadataEntity<'relatedRecordPath'>;
  };
  validationRule: {
    flatEntityMaps: FlatValidationRuleMaps;
    universalActions: {
      create: UniversalCreateValidationRuleAction;
      update: UniversalUpdateValidationRuleAction;
      delete: UniversalDeleteValidationRuleAction;
    };
    flatActions: {
      create: FlatCreateValidationRuleAction;
      update: FlatUpdateValidationRuleAction;
      delete: FlatDeleteValidationRuleAction;
    };
    flatEntity: FlatValidationRule;
    universalFlatEntity: UniversalFlatValidationRule;
    entity: MetadataEntity<'validationRule'>;
  };
  workflow: {
    flatEntityMaps: FlatWorkflowMaps;
    universalActions: {
      create: UniversalCreateWorkflowAction;
      update: UniversalUpdateWorkflowAction;
      delete: UniversalDeleteWorkflowAction;
    };
    flatActions: {
      create: FlatCreateWorkflowAction;
      update: FlatUpdateWorkflowAction;
      delete: FlatDeleteWorkflowAction;
    };
    flatEntity: FlatWorkflow;
    universalFlatEntity: UniversalFlatWorkflow;
    entity: MetadataEntity<'workflow'>;
  };
  workflowVersion: {
    flatEntityMaps: FlatWorkflowVersionMaps;
    universalActions: {
      create: UniversalCreateWorkflowVersionAction;
      update: UniversalUpdateWorkflowVersionAction;
      delete: UniversalDeleteWorkflowVersionAction;
    };
    flatActions: {
      create: FlatCreateWorkflowVersionAction;
      update: FlatUpdateWorkflowVersionAction;
      delete: FlatDeleteWorkflowVersionAction;
    };
    flatEntity: FlatWorkflowVersion;
    universalFlatEntity: UniversalFlatWorkflowVersion;
    entity: MetadataEntity<'workflowVersion'>;
  };
};
