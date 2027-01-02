import { type AllMetadataName } from 'twenty-shared/metadata';

import { type FlatAgent } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { type FlatApplicationVariable } from 'src/engine/metadata-modules/flat-application-variable/types/flat-application-variable.type';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { type FlatConnectionProvider } from 'src/engine/metadata-modules/flat-connection-provider/types/flat-connection-provider.type';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type MetadataEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-entity.type';
import { type FlatEventMetadata } from 'src/engine/metadata-modules/flat-event-metadata/types/flat-event-metadata.type';
import { type FlatFieldMetadataOption } from 'src/engine/metadata-modules/flat-field-metadata-option/types/flat-field-metadata-option.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatFieldPermission } from 'src/engine/metadata-modules/flat-field-permission/types/flat-field-permission.type';
import { type FlatFrontComponent } from 'src/engine/metadata-modules/flat-front-component/types/flat-front-component.type';
import { type FlatInboxChannelRole } from 'src/engine/metadata-modules/flat-inbox-channel-role/types/flat-inbox-channel-role.type';
import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';
import { type FlatIndexMetadata } from 'src/engine/metadata-modules/flat-index-metadata/types/flat-index-metadata.type';
import { type FlatMcpServer } from 'src/engine/metadata-modules/flat-mcp-server/types/flat-mcp-server.type';
import { type FlatMessagingProvider } from 'src/engine/metadata-modules/flat-messaging-provider/types/flat-messaging-provider.type';
import { type FlatNavigationMenuItemMaps } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item-maps.type';
import { type FlatNavigationMenuItem } from 'src/engine/metadata-modules/flat-navigation-menu-item/types/flat-navigation-menu-item.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatPageLayoutFilterBindingMaps } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding-maps.type';
import { type FlatPageLayoutFilterBinding } from 'src/engine/metadata-modules/flat-page-layout-filter-binding/types/flat-page-layout-filter-binding.type';
import { type FlatPageLayoutFilter } from 'src/engine/metadata-modules/flat-page-layout-filter/types/flat-page-layout-filter.type';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayoutWidget } from 'src/engine/metadata-modules/flat-page-layout-widget/types/flat-page-layout-widget.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';
import { type FlatPermissionFlag } from 'src/engine/metadata-modules/flat-permission-flag/types/flat-permission-flag.type';
import { type FlatRelatedRecordPath } from 'src/engine/metadata-modules/flat-related-record-path/types/flat-related-record-path.type';
import { type FlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application.type';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRoleTarget } from 'src/engine/metadata-modules/flat-role-target/types/flat-role-target.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { type FlatSearchFieldMetadata } from 'src/engine/metadata-modules/flat-search-field-metadata/types/flat-search-field-metadata.type';
import { type FlatSettingsMenuItem } from 'src/engine/metadata-modules/flat-settings-menu-item/types/flat-settings-menu-item.type';
import { type FlatSkill } from 'src/engine/metadata-modules/flat-skill/types/flat-skill.type';
import { type FlatTimelineActivityType } from 'src/engine/metadata-modules/flat-timeline-activity-type/types/flat-timeline-activity-type.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';
import { type FlatValidationRule } from 'src/engine/metadata-modules/flat-validation-rule/types/flat-validation-rule.type';
import { type FlatViewFieldGroup } from 'src/engine/metadata-modules/flat-view-field-group/types/flat-view-field-group.type';
import { type FlatViewField } from 'src/engine/metadata-modules/flat-view-field/types/flat-view-field.type';
import { type FlatViewFilterGroup } from 'src/engine/metadata-modules/flat-view-filter-group/types/flat-view-filter-group.type';
import { type FlatViewFilter } from 'src/engine/metadata-modules/flat-view-filter/types/flat-view-filter.type';
import { type FlatViewGroup } from 'src/engine/metadata-modules/flat-view-group/types/flat-view-group.type';
import { type FlatViewSort } from 'src/engine/metadata-modules/flat-view-sort/types/flat-view-sort.type';
import { type FlatView } from 'src/engine/metadata-modules/flat-view/types/flat-view.type';
import { type FlatWebhook } from 'src/engine/metadata-modules/flat-webhook/types/flat-webhook.type';
import { type FlatWorkflowVersion } from 'src/engine/metadata-modules/flat-workflow-version/types/flat-workflow-version.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';
import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { type FlatRowLevelPermissionPredicateGroup } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate-group.type';
import { type FlatRowLevelPermissionPredicate } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-predicate.type';
import { type FlatRowLevelPermissionRule } from 'src/engine/metadata-modules/row-level-permission-predicate/types/flat-row-level-permission-rule.type';
import { type UniversalFlatAgent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-agent.type';
import { type UniversalFlatApplicationVariable } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-application-variable.type';
import { type UniversalFlatCommandMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-command-menu-item.type';
import { type UniversalFlatConnectionProvider } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-connection-provider.type';
import { type UniversalFlatEventMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-event-metadata.type';
import { type UniversalFlatFieldMetadataOption } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata-option.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { type UniversalFlatFieldPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-permission.type';
import { type UniversalFlatFrontComponent } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-front-component.type';
import { type UniversalFlatInboxChannelRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel-role.type';
import { type UniversalFlatInboxChannel } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-inbox-channel.type';
import { type UniversalFlatIndexMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-index-metadata.type';
import { type UniversalFlatLogicFunction } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-logic-function.type';
import { type UniversalFlatMcpServer } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-mcp-server.type';
import { type UniversalFlatMessagingProvider } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-messaging-provider.type';
import { type UniversalFlatNavigationMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-navigation-menu-item.type';
import { type UniversalFlatObjectMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-metadata.type';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';
import { type UniversalFlatPageLayoutFilterBinding } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter-binding.type';
import { type UniversalFlatPageLayoutFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-filter.type';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';
import { type UniversalFlatPageLayout } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout.type';
import { type UniversalFlatPermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-permission-flag.type';
import { type UniversalFlatRelatedRecordPath } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-related-record-path.type';
import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';
import { type UniversalFlatRolePermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-permission-flag.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type UniversalFlatRowLevelPermissionPredicateGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate-group.type';
import { type UniversalFlatRowLevelPermissionPredicate } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-predicate.type';
import { type UniversalFlatRowLevelPermissionRule } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-row-level-permission-rule.type';
import { type UniversalFlatSearchFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-search-field-metadata.type';
import { type UniversalFlatSettingsMenuItem } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-settings-menu-item.type';
import { type UniversalFlatSkill } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-skill.type';
import { type UniversalFlatTimelineActivityType } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-timeline-activity-type.type';
import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';
import { type UniversalFlatValidationRule } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-validation-rule.type';
import { type UniversalFlatViewFieldGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field-group.type';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';
import { type UniversalFlatViewFilterGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter-group.type';
import { type UniversalFlatViewFilter } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-filter.type';
import { type UniversalFlatViewGroup } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-group.type';
import { type UniversalFlatViewSort } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-sort.type';
import { type UniversalFlatView } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view.type';
import { type UniversalFlatWebhook } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-webhook.type';
import { type UniversalFlatWorkflowVersion } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow-version.type';
import { type UniversalFlatWorkflow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-workflow.type';
import {
  type FlatCreateFieldAction,
  type FlatDeleteFieldAction,
  type FlatUpdateFieldAction,
  type UniversalCreateFieldAction,
  type UniversalDeleteFieldAction,
  type UniversalUpdateFieldAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/field/types/workspace-migration-field-action.type';
import {
  type FlatCreateIndexAction,
  type FlatDeleteIndexAction,
  type FlatUpdateIndexAction,
  type UniversalCreateIndexAction,
  type UniversalDeleteIndexAction,
  type UniversalUpdateIndexAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/index/types/workspace-migration-index-action.type';
import {
  type FlatCreateObjectAction,
  type FlatDeleteObjectAction,
  type FlatUpdateObjectAction,
  type UniversalCreateObjectAction,
  type UniversalDeleteObjectAction,
  type UniversalUpdateObjectAction,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/object/types/workspace-migration-object-action.type';
import { type BaseFlatCreateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-flat-create-workspace-migration-action.type';
import { type BaseFlatDeleteWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-flat-delete-workspace-migration-action.type';
import { type BaseFlatUpdateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-flat-update-workspace-migration-action.type';
import { type BaseUniversalCreateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-universal-create-workspace-migration-action.type';
import { type BaseUniversalDeleteWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-universal-delete-workspace-migration-action.type';
import { type BaseUniversalUpdateWorkspaceMigrationAction } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/base-universal-update-workspace-migration-action.type';

type CustomWorkspaceMigrationActions = {
  fieldMetadata: {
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
  };
  objectMetadata: {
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
  };
  index: {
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
  };
};

type FlatEntityDefinitionByMetadataName = {
  fieldMetadata: {
    flatEntity: FlatFieldMetadata;
    universalFlatEntity: UniversalFlatFieldMetadata;
    flatEntityMaps: FlatEntityMaps<FlatFieldMetadata>;
  };
  objectMetadata: {
    flatEntity: FlatObjectMetadata;
    universalFlatEntity: UniversalFlatObjectMetadata;
    flatEntityMaps: FlatEntityMaps<FlatObjectMetadata>;
  };
  view: {
    flatEntity: FlatView;
    universalFlatEntity: UniversalFlatView;
    flatEntityMaps: FlatEntityMaps<FlatView>;
  };
  viewField: {
    flatEntity: FlatViewField;
    universalFlatEntity: UniversalFlatViewField;
    flatEntityMaps: FlatEntityMaps<FlatViewField>;
  };
  viewFieldGroup: {
    flatEntity: FlatViewFieldGroup;
    universalFlatEntity: UniversalFlatViewFieldGroup;
    flatEntityMaps: FlatEntityMaps<FlatViewFieldGroup>;
  };
  viewGroup: {
    flatEntity: FlatViewGroup;
    universalFlatEntity: UniversalFlatViewGroup;
    flatEntityMaps: FlatEntityMaps<FlatViewGroup>;
  };
  viewSort: {
    flatEntity: FlatViewSort;
    universalFlatEntity: UniversalFlatViewSort;
    flatEntityMaps: FlatEntityMaps<FlatViewSort>;
  };
  rowLevelPermissionPredicate: {
    flatEntity: FlatRowLevelPermissionPredicate;
    universalFlatEntity: UniversalFlatRowLevelPermissionPredicate;
    flatEntityMaps: FlatEntityMaps<FlatRowLevelPermissionPredicate>;
  };
  rowLevelPermissionPredicateGroup: {
    flatEntity: FlatRowLevelPermissionPredicateGroup;
    universalFlatEntity: UniversalFlatRowLevelPermissionPredicateGroup;
    flatEntityMaps: FlatEntityMaps<FlatRowLevelPermissionPredicateGroup>;
  };
  rowLevelPermissionRule: {
    flatEntity: FlatRowLevelPermissionRule;
    universalFlatEntity: UniversalFlatRowLevelPermissionRule;
    flatEntityMaps: FlatEntityMaps<FlatRowLevelPermissionRule>;
  };
  viewFilterGroup: {
    flatEntity: FlatViewFilterGroup;
    universalFlatEntity: UniversalFlatViewFilterGroup;
    flatEntityMaps: FlatEntityMaps<FlatViewFilterGroup>;
  };
  index: {
    flatEntity: FlatIndexMetadata;
    universalFlatEntity: UniversalFlatIndexMetadata;
    flatEntityMaps: FlatEntityMaps<FlatIndexMetadata>;
  };
  logicFunction: {
    flatEntity: FlatLogicFunction;
    universalFlatEntity: UniversalFlatLogicFunction;
    flatEntityMaps: FlatEntityMaps<FlatLogicFunction>;
  };
  viewFilter: {
    flatEntity: FlatViewFilter;
    universalFlatEntity: UniversalFlatViewFilter;
    flatEntityMaps: FlatEntityMaps<FlatViewFilter>;
  };
  role: {
    flatEntity: FlatRole;
    universalFlatEntity: UniversalFlatRole;
    flatEntityMaps: FlatEntityMaps<FlatRole>;
  };
  roleTarget: {
    flatEntity: FlatRoleTarget;
    universalFlatEntity: UniversalFlatRoleTarget;
    flatEntityMaps: FlatEntityMaps<FlatRoleTarget>;
  };
  agent: {
    flatEntity: FlatAgent;
    universalFlatEntity: UniversalFlatAgent;
    flatEntityMaps: FlatEntityMaps<FlatAgent>;
  };
  skill: {
    flatEntity: FlatSkill;
    universalFlatEntity: UniversalFlatSkill;
    flatEntityMaps: FlatEntityMaps<FlatSkill>;
  };
  commandMenuItem: {
    flatEntity: FlatCommandMenuItem;
    universalFlatEntity: UniversalFlatCommandMenuItem;
    flatEntityMaps: FlatEntityMaps<FlatCommandMenuItem>;
  };
  navigationMenuItem: {
    flatEntity: FlatNavigationMenuItem;
    universalFlatEntity: UniversalFlatNavigationMenuItem;
    flatEntityMaps: FlatNavigationMenuItemMaps;
  };
  rolePermissionFlag: {
    flatEntity: FlatRolePermissionFlag;
    universalFlatEntity: UniversalFlatRolePermissionFlag;
    flatEntityMaps: FlatEntityMaps<FlatRolePermissionFlag>;
  };
  roleApplication: {
    flatEntity: FlatRoleApplication;
    universalFlatEntity: UniversalFlatRoleApplication;
    flatEntityMaps: FlatEntityMaps<FlatRoleApplication>;
  };
  permissionFlag: {
    flatEntity: FlatPermissionFlag;
    universalFlatEntity: UniversalFlatPermissionFlag;
    flatEntityMaps: FlatEntityMaps<FlatPermissionFlag>;
  };
  objectPermission: {
    flatEntity: FlatObjectPermission;
    universalFlatEntity: UniversalFlatObjectPermission;
    flatEntityMaps: FlatEntityMaps<FlatObjectPermission>;
  };
  fieldPermission: {
    flatEntity: FlatFieldPermission;
    universalFlatEntity: UniversalFlatFieldPermission;
    flatEntityMaps: FlatEntityMaps<FlatFieldPermission>;
  };
  pageLayout: {
    flatEntity: FlatPageLayout;
    universalFlatEntity: UniversalFlatPageLayout;
    flatEntityMaps: FlatEntityMaps<FlatPageLayout>;
  };
  pageLayoutWidget: {
    flatEntity: FlatPageLayoutWidget;
    universalFlatEntity: UniversalFlatPageLayoutWidget;
    flatEntityMaps: FlatEntityMaps<FlatPageLayoutWidget>;
  };
  pageLayoutTab: {
    flatEntity: FlatPageLayoutTab;
    universalFlatEntity: UniversalFlatPageLayoutTab;
    flatEntityMaps: FlatEntityMaps<FlatPageLayoutTab>;
  };
  pageLayoutFilter: {
    flatEntity: FlatPageLayoutFilter;
    universalFlatEntity: UniversalFlatPageLayoutFilter;
    flatEntityMaps: FlatEntityMaps<FlatPageLayoutFilter>;
  };
  pageLayoutFilterBinding: {
    flatEntity: FlatPageLayoutFilterBinding;
    universalFlatEntity: UniversalFlatPageLayoutFilterBinding;
    flatEntityMaps: FlatPageLayoutFilterBindingMaps;
  };
  frontComponent: {
    flatEntity: FlatFrontComponent;
    universalFlatEntity: UniversalFlatFrontComponent;
    flatEntityMaps: FlatEntityMaps<FlatFrontComponent>;
  };
  webhook: {
    flatEntity: FlatWebhook;
    universalFlatEntity: UniversalFlatWebhook;
    flatEntityMaps: FlatEntityMaps<FlatWebhook>;
  };
  mcpServer: {
    flatEntity: FlatMcpServer;
    universalFlatEntity: UniversalFlatMcpServer;
    flatEntityMaps: FlatEntityMaps<FlatMcpServer>;
  };
  applicationVariable: {
    flatEntity: FlatApplicationVariable;
    universalFlatEntity: UniversalFlatApplicationVariable;
    flatEntityMaps: FlatEntityMaps<FlatApplicationVariable>;
  };
  connectionProvider: {
    flatEntity: FlatConnectionProvider;
    universalFlatEntity: UniversalFlatConnectionProvider;
    flatEntityMaps: FlatEntityMaps<FlatConnectionProvider>;
  };
  messagingProvider: {
    flatEntity: FlatMessagingProvider;
    universalFlatEntity: UniversalFlatMessagingProvider;
    flatEntityMaps: FlatEntityMaps<FlatMessagingProvider>;
  };
  eventMetadata: {
    flatEntity: FlatEventMetadata;
    universalFlatEntity: UniversalFlatEventMetadata;
    flatEntityMaps: FlatEntityMaps<FlatEventMetadata>;
  };
  trigger: {
    flatEntity: FlatTrigger;
    universalFlatEntity: UniversalFlatTrigger;
    flatEntityMaps: FlatEntityMaps<FlatTrigger>;
  };
  searchFieldMetadata: {
    flatEntity: FlatSearchFieldMetadata;
    universalFlatEntity: UniversalFlatSearchFieldMetadata;
    flatEntityMaps: FlatEntityMaps<FlatSearchFieldMetadata>;
  };
  timelineActivityType: {
    flatEntity: FlatTimelineActivityType;
    universalFlatEntity: UniversalFlatTimelineActivityType;
    flatEntityMaps: FlatEntityMaps<FlatTimelineActivityType>;
  };
  agentChatChannel: {
    flatEntity: FlatInboxChannel;
    universalFlatEntity: UniversalFlatInboxChannel;
    flatEntityMaps: FlatEntityMaps<FlatInboxChannel>;
  };
  agentChatChannelRole: {
    flatEntity: FlatInboxChannelRole;
    universalFlatEntity: UniversalFlatInboxChannelRole;
    flatEntityMaps: FlatEntityMaps<FlatInboxChannelRole>;
  };
  settingsMenuItem: {
    flatEntity: FlatSettingsMenuItem;
    universalFlatEntity: UniversalFlatSettingsMenuItem;
    flatEntityMaps: FlatEntityMaps<FlatSettingsMenuItem>;
  };
  fieldMetadataOption: {
    flatEntity: FlatFieldMetadataOption;
    universalFlatEntity: UniversalFlatFieldMetadataOption;
    flatEntityMaps: FlatEntityMaps<FlatFieldMetadataOption>;
  };
  relatedRecordPath: {
    flatEntity: FlatRelatedRecordPath;
    universalFlatEntity: UniversalFlatRelatedRecordPath;
    flatEntityMaps: FlatEntityMaps<FlatRelatedRecordPath>;
  };
  validationRule: {
    flatEntity: FlatValidationRule;
    universalFlatEntity: UniversalFlatValidationRule;
    flatEntityMaps: FlatEntityMaps<FlatValidationRule>;
  };
  workflow: {
    flatEntity: FlatWorkflow;
    universalFlatEntity: UniversalFlatWorkflow;
    flatEntityMaps: FlatEntityMaps<FlatWorkflow>;
  };
  workflowVersion: {
    flatEntity: FlatWorkflowVersion;
    universalFlatEntity: UniversalFlatWorkflowVersion;
    flatEntityMaps: FlatEntityMaps<FlatWorkflowVersion>;
  };
};

export type AllFlatEntityTypesByMetadataName = {
  [TMetadataName in AllMetadataName]: {
    flatEntity: FlatEntityDefinitionByMetadataName[TMetadataName]['flatEntity'];
    universalFlatEntity: FlatEntityDefinitionByMetadataName[TMetadataName]['universalFlatEntity'];
    flatEntityMaps: FlatEntityDefinitionByMetadataName[TMetadataName]['flatEntityMaps'];
    entity: MetadataEntity<TMetadataName>;
    universalActions: TMetadataName extends keyof CustomWorkspaceMigrationActions
      ? CustomWorkspaceMigrationActions[TMetadataName]['universalActions']
      : {
          create: BaseUniversalCreateWorkspaceMigrationAction<TMetadataName>;
          update: BaseUniversalUpdateWorkspaceMigrationAction<TMetadataName>;
          delete: BaseUniversalDeleteWorkspaceMigrationAction<TMetadataName>;
        };
    flatActions: TMetadataName extends keyof CustomWorkspaceMigrationActions
      ? CustomWorkspaceMigrationActions[TMetadataName]['flatActions']
      : {
          create: BaseFlatCreateWorkspaceMigrationAction<TMetadataName>;
          update: BaseFlatUpdateWorkspaceMigrationAction<TMetadataName>;
          delete: BaseFlatDeleteWorkspaceMigrationAction<TMetadataName>;
        };
  };
};
