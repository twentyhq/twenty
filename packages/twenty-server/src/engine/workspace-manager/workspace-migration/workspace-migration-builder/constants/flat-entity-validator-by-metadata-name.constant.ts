import { type Type } from '@nestjs/common';

import { type AllMetadataName } from 'twenty-shared/metadata';

import { FlatAgentValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-agent-validator.service';
import { FlatInboxChannelValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-inbox-channel-validator.service';
import { FlatInboxChannelRoleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-inbox-channel-role-validator.service';
import { FlatApplicationVariableValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-application-variable-validator.service';
import { FlatCommandMenuItemValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-command-menu-item-validator.service';
import { FlatConnectionProviderValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-connection-provider-validator.service';
import { FlatEventMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-event-metadata-validator.service';
import { FlatFieldMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-metadata-validator.service';
import { FlatFieldMetadataOptionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-metadata-option-validator.service';
import { FlatFieldPermissionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-field-permission-validator.service';
import { FlatFrontComponentValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-front-component-validator.service';
import { FlatIndexValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-index-metadata-validator.service';
import { FlatLogicFunctionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-logic-function-validator.service';
import { FlatMcpServerValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-mcp-server-validator.service';
import { FlatMessagingProviderValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-messaging-provider-validator.service';
import { FlatNavigationMenuItemValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-navigation-menu-item-validator.service';
import { FlatObjectMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-object-metadata-validator.service';
import { FlatObjectPermissionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-object-permission-validator.service';
import { FlatPageLayoutValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-validator.service';
import { FlatPageLayoutFilterValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-filter-validator.service';
import { FlatPageLayoutFilterBindingValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-filter-binding-validator.service';
import { FlatPageLayoutTabValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-tab-validator.service';
import { FlatPageLayoutWidgetValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-page-layout-widget-validator.service';
import { FlatPermissionFlagValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-permission-flag-validator.service';
import { FlatRelatedRecordPathValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-related-record-path-validator.service';
import { FlatRoleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-validator.service';
import { FlatRoleApplicationValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-application-validator.service';
import { FlatRolePermissionFlagValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-permission-flag-validator.service';
import { FlatRoleTargetValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-role-target-validator.service';
import { FlatRowLevelPermissionPredicateValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-predicate-validator.service';
import { FlatRowLevelPermissionPredicateGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-predicate-group-validator.service';
import { FlatRowLevelPermissionRuleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-row-level-permission-rule-validator.service';
import { FlatSearchFieldMetadataValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-search-field-metadata-validator.service';
import { FlatSettingsMenuItemValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-settings-menu-item-validator.service';
import { FlatSkillValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-skill-validator.service';
import { FlatTimelineActivityTypeValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-timeline-activity-type-validator.service';
import { FlatTriggerValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-trigger-validator.service';
import { FlatValidationRuleValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-validation-rule-validator.service';
import { FlatViewValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-validator.service';
import { FlatViewFieldValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-field-validator.service';
import { FlatViewFieldGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-field-group-validator.service';
import { FlatViewFilterValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-filter-validator.service';
import { FlatViewFilterGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-filter-group-validator.service';
import { FlatViewGroupValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-group-validator.service';
import { FlatViewSortValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-view-sort-validator.service';
import { FlatWebhookValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-webhook-validator.service';
import { FlatWorkflowValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-workflow-validator.service';
import { FlatWorkflowVersionValidatorService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/services/flat-workflow-version-validator.service';
import { type FlatEntityValidator } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/flat-entity-validator.type';

// Key order is the execution order: each entity validates against the optimistic maps left by the previous ones, so do not reorder
export const FLAT_ENTITY_VALIDATOR_BY_METADATA_NAME: {
  [TMetadataName in AllMetadataName]: Type<FlatEntityValidator<TMetadataName>>;
} = {
  objectMetadata: FlatObjectMetadataValidatorService,
  fieldMetadata: FlatFieldMetadataValidatorService,
  // Right after fields, so the entities built next validate against the options of this migration
  fieldMetadataOption: FlatFieldMetadataOptionValidatorService,
  index: FlatIndexValidatorService,
  view: FlatViewValidatorService,
  viewFieldGroup: FlatViewFieldGroupValidatorService,
  viewField: FlatViewFieldValidatorService,
  viewFilterGroup: FlatViewFilterGroupValidatorService,
  viewFilter: FlatViewFilterValidatorService,
  viewGroup: FlatViewGroupValidatorService,
  viewSort: FlatViewSortValidatorService,
  searchFieldMetadata: FlatSearchFieldMetadataValidatorService,
  // logic functions validate the permission flags they require
  permissionFlag: FlatPermissionFlagValidatorService,
  logicFunction: FlatLogicFunctionValidatorService,
  role: FlatRoleValidatorService,
  rowLevelPermissionPredicateGroup:
    FlatRowLevelPermissionPredicateGroupValidatorService,
  rowLevelPermissionRule: FlatRowLevelPermissionRuleValidatorService,
  rowLevelPermissionPredicate: FlatRowLevelPermissionPredicateValidatorService,
  objectPermission: FlatObjectPermissionValidatorService,
  fieldPermission: FlatFieldPermissionValidatorService,
  rolePermissionFlag: FlatRolePermissionFlagValidatorService,
  roleApplication: FlatRoleApplicationValidatorService,
  agent: FlatAgentValidatorService,
  roleTarget: FlatRoleTargetValidatorService,
  skill: FlatSkillValidatorService,
  frontComponent: FlatFrontComponentValidatorService,
  commandMenuItem: FlatCommandMenuItemValidatorService,
  pageLayout: FlatPageLayoutValidatorService,
  pageLayoutTab: FlatPageLayoutTabValidatorService,
  pageLayoutFilter: FlatPageLayoutFilterValidatorService,
  pageLayoutWidget: FlatPageLayoutWidgetValidatorService,
  pageLayoutFilterBinding: FlatPageLayoutFilterBindingValidatorService,
  navigationMenuItem: FlatNavigationMenuItemValidatorService,
  webhook: FlatWebhookValidatorService,
  applicationVariable: FlatApplicationVariableValidatorService,
  connectionProvider: FlatConnectionProviderValidatorService,
  messagingProvider: FlatMessagingProviderValidatorService,
  mcpServer: FlatMcpServerValidatorService,
  eventMetadata: FlatEventMetadataValidatorService,
  timelineActivityType: FlatTimelineActivityTypeValidatorService,
  relatedRecordPath: FlatRelatedRecordPathValidatorService,
  validationRule: FlatValidationRuleValidatorService,
  workflow: FlatWorkflowValidatorService,
  workflowVersion: FlatWorkflowVersionValidatorService,
  // triggers validate the logic function, agent or workflow they start
  trigger: FlatTriggerValidatorService,
  settingsMenuItem: FlatSettingsMenuItemValidatorService,
  agentChatChannel: FlatInboxChannelValidatorService,
  agentChatChannelRole: FlatInboxChannelRoleValidatorService,
};
