import { type AllMetadataName } from 'twenty-shared/metadata';
import { type Expect } from 'twenty-shared/testing';
import { type ExtractPropertiesThatEndsWithId } from 'twenty-shared/types';
import { type Relation } from 'typeorm';

import { type ExtractEntityManyToOneEntityRelationProperties } from 'src/engine/metadata-modules/flat-entity/types/extract-entity-many-to-one-entity-relation-properties.type';
import { type MetadataEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-entity.type';
import { type SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';

type ManyToOneRelationConfiguration<
  TSourceMetadataName extends AllMetadataName,
  TRelationProperty extends ExtractEntityManyToOneEntityRelationProperties<
    MetadataEntity<TSourceMetadataName>
  >,
> =
  NonNullable<
    MetadataEntity<TSourceMetadataName>[TRelationProperty]
  > extends Relation<infer _TTargetEntity extends SyncableEntity>
    ? {
        foreignKey: ExtractPropertiesThatEndsWithId<
          MetadataEntity<TSourceMetadataName>,
          'id' | 'workspaceId'
        >;
      }
    : null;

type ManyToOneMetadataRelationsProperties = {
  [TSourceMetadataName in AllMetadataName]: {
    [
      TRelationProperty in ExtractEntityManyToOneEntityRelationProperties<
        MetadataEntity<TSourceMetadataName>
      >
    ]: ManyToOneRelationConfiguration<TSourceMetadataName, TRelationProperty>;
  };
};

export const ALL_MANY_TO_ONE_METADATA_FOREIGN_KEY = {
  agent: {
    workspace: null,
    application: null,
    createdBy: null,
  },
  skill: {
    workspace: null,
    application: null,
  },
  commandMenuItem: {
    workspace: null,
    application: null,
    availabilityObjectMetadata: {
      foreignKey: 'availabilityObjectMetadataId',
    },
    navigationTargetObjectMetadata: {
      foreignKey: 'navigationTargetObjectMetadataId',
    },
    frontComponent: {
      foreignKey: 'frontComponentId',
    },
    pageLayout: {
      foreignKey: 'pageLayoutId',
    },
  },
  navigationMenuItem: {
    workspace: null,
    userWorkspace: null,
    application: null,
    targetObjectMetadata: {
      foreignKey: 'targetObjectMetadataId',
    },
    parent: {
      foreignKey: 'parentId',
    },
    view: {
      foreignKey: 'viewId',
    },
    pageLayout: {
      foreignKey: 'pageLayoutId',
    },
    inboxChannel: {
      foreignKey: 'agentChatChannelId',
    },
    workflow: {
      foreignKey: 'workflowId',
    },
    agent: {
      foreignKey: 'agentId',
    },
  },
  fieldMetadata: {
    object: {
      foreignKey: 'objectMetadataId',
    },
    workspace: null,
    application: null,
    relationTargetFieldMetadata: {
      foreignKey: 'relationTargetFieldMetadataId',
    },
    relationTargetObjectMetadata: {
      foreignKey: 'relationTargetObjectMetadataId',
    },
  },
  objectMetadata: {
    workspace: null,
    application: null,
  },
  view: {
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    workspace: null,
    createdBy: null,
    application: null,
    calendarFieldMetadata: {
      foreignKey: 'calendarFieldMetadataId',
    },
    calendarEndFieldMetadata: {
      foreignKey: 'calendarEndFieldMetadataId',
    },
    listPinnedFieldMetadata: {
      foreignKey: 'listPinnedFieldMetadataId',
    },
    kanbanAggregateOperationFieldMetadata: {
      foreignKey: 'kanbanAggregateOperationFieldMetadataId',
    },
    mainGroupByFieldMetadata: {
      foreignKey: 'mainGroupByFieldMetadataId',
    },
  },
  viewField: {
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    view: {
      foreignKey: 'viewId',
    },
    viewFieldGroup: {
      foreignKey: 'viewFieldGroupId',
    },
    relationTargetFieldMetadata: {
      foreignKey: 'relationTargetFieldMetadataId',
    },
    workspace: null,
    application: null,
  },
  viewFieldGroup: {
    view: {
      foreignKey: 'viewId',
    },
    workspace: null,
    application: null,
  },
  viewFilter: {
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    view: {
      foreignKey: 'viewId',
    },
    relationTargetFieldMetadata: {
      foreignKey: 'relationTargetFieldMetadataId',
    },
    viewFilterGroup: {
      foreignKey: 'viewFilterGroupId',
    },
    workspace: null,
    application: null,
  },
  viewGroup: {
    view: {
      foreignKey: 'viewId',
    },
    workspace: null,
    application: null,
  },
  index: {
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    workspace: null,
    application: null,
  },
  logicFunction: {
    workspace: null,
    application: null,
  },
  role: {
    workspace: null,
    application: null,
  },
  roleTarget: {
    role: {
      foreignKey: 'roleId',
    },
    agent: {
      foreignKey: 'agentId',
    },
    apiKey: null,
    webhook: {
      foreignKey: 'webhookId',
    },
    workflow: {
      foreignKey: 'workflowId',
    },
    targetApplication: null,
    workspace: null,
    application: null,
  },
  rolePermissionFlag: {
    workspace: null,
    application: null,
    role: {
      foreignKey: 'roleId',
    },
    permissionFlag: {
      foreignKey: 'permissionFlagId',
    },
    workflow: {
      foreignKey: 'workflowId',
    },
    inboxChannel: {
      foreignKey: 'inboxChannelId',
    },
    agent: {
      foreignKey: 'agentId',
    },
    view: {
      foreignKey: 'viewId',
    },
    pageLayout: {
      foreignKey: 'pageLayoutId',
    },
  },
  roleApplication: {
    workspace: null,
    application: null,
    role: {
      foreignKey: 'roleId',
    },
    authorizedApplication: null,
  },
  permissionFlag: {
    workspace: null,
    application: null,
  },
  objectPermission: {
    workspace: null,
    application: null,
    role: {
      foreignKey: 'roleId',
    },
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
  },
  fieldPermission: {
    workspace: null,
    application: null,
    role: {
      foreignKey: 'roleId',
    },
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    rowLevelPermissionPredicateGroup: {
      foreignKey: 'rowLevelPermissionPredicateGroupId',
    },
    rowLevelPermissionRule: {
      foreignKey: 'rowLevelPermissionRuleId',
    },
    sourceFieldMetadata: {
      foreignKey: 'sourceFieldMetadataId',
    },
  },
  pageLayout: {
    workspace: null,
    createdBy: null,
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    application: null,
    defaultTabToFocusOnMobileAndSidePanel: {
      foreignKey: 'defaultTabToFocusOnMobileAndSidePanelId',
    },
  },
  pageLayoutTab: {
    workspace: null,
    pageLayout: {
      foreignKey: 'pageLayoutId',
    },
    application: null,
  },
  pageLayoutFilter: {
    workspace: null,
    pageLayout: {
      foreignKey: 'pageLayoutId',
    },
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    targetObjectMetadata: {
      foreignKey: 'targetObjectMetadataId',
    },
    application: null,
  },
  pageLayoutFilterBinding: {
    workspace: null,
    pageLayoutFilter: {
      foreignKey: 'pageLayoutFilterId',
    },
    pageLayoutWidget: {
      foreignKey: 'pageLayoutWidgetId',
    },
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    relationTargetFieldMetadata: {
      foreignKey: 'relationTargetFieldMetadataId',
    },
    application: null,
  },
  pageLayoutWidget: {
    workspace: null,
    pageLayoutTab: {
      foreignKey: 'pageLayoutTabId',
    },
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    application: null,
  },
  rowLevelPermissionPredicate: {
    workspace: null,
    role: {
      foreignKey: 'roleId',
    },
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    relationFieldMetadata: {
      foreignKey: 'relationFieldMetadataId',
    },
    workspaceMemberFieldMetadata: {
      foreignKey: 'workspaceMemberFieldMetadataId',
    },
    workspaceMemberRelationFieldMetadata: {
      foreignKey: 'workspaceMemberRelationFieldMetadataId',
    },
    workspaceMemberRelationFilterFieldMetadata: {
      foreignKey: 'workspaceMemberRelationFilterFieldMetadataId',
    },
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    rowLevelPermissionPredicateGroup: {
      foreignKey: 'rowLevelPermissionPredicateGroupId',
    },
    application: null,
    rowLevelPermissionRule: {
      foreignKey: 'rowLevelPermissionRuleId',
    },
  },
  rowLevelPermissionPredicateGroup: {
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    role: {
      foreignKey: 'roleId',
    },
    parentRowLevelPermissionPredicateGroup: {
      foreignKey: 'parentRowLevelPermissionPredicateGroupId',
    },
    workspace: null,
    application: null,
    rowLevelPermissionRule: {
      foreignKey: 'rowLevelPermissionRuleId',
    },
  },
  rowLevelPermissionRule: {
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    role: {
      foreignKey: 'roleId',
    },
    workspace: null,
    application: null,
  },
  viewFilterGroup: {
    application: null,
    parentViewFilterGroup: {
      foreignKey: 'parentViewFilterGroupId',
    },
    view: {
      foreignKey: 'viewId',
    },
    workspace: null,
  },
  frontComponent: {
    workspace: null,
    application: null,
  },
  webhook: {
    workspace: null,
    application: null,
  },
  mcpServer: {
    workspace: null,
    application: null,
    connectionProvider: {
      foreignKey: 'connectionProviderId',
    },
  },
  applicationVariable: {
    workspace: null,
    application: null,
  },
  viewSort: {
    application: null,
    workspace: null,
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    relationTargetFieldMetadata: {
      foreignKey: 'relationTargetFieldMetadataId',
    },
    view: {
      foreignKey: 'viewId',
    },
  },
  connectionProvider: {
    workspace: null,
    application: null,
  },
  messagingProvider: {
    workspace: null,
    application: null,
  },
  eventMetadata: {
    workspace: null,
    application: null,
  },
  trigger: {
    workspace: null,
    application: null,
    logicFunction: {
      foreignKey: 'logicFunctionId',
    },
    agent: {
      foreignKey: 'agentId',
    },
    workflow: {
      foreignKey: 'workflowId',
    },
    createdBy: null,
  },
  timelineActivityType: {
    workspace: null,
    application: null,
  },
  settingsMenuItem: {
    workspace: null,
    application: null,
    frontComponent: {
      foreignKey: 'frontComponentId',
    },
  },
  searchFieldMetadata: {
    workspace: null,
    application: null,
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
    tsVectorFieldMetadata: {
      foreignKey: 'tsVectorFieldMetadataId',
    },
  },
  fieldMetadataOption: {
    workspace: null,
    application: null,
    fieldMetadata: {
      foreignKey: 'fieldMetadataId',
    },
  },
  relatedRecordPath: {
    workspace: null,
    application: null,
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    firstFieldMetadata: {
      foreignKey: 'firstFieldMetadataId',
    },
    secondFieldMetadata: {
      foreignKey: 'secondFieldMetadataId',
    },
    thirdFieldMetadata: {
      foreignKey: 'thirdFieldMetadataId',
    },
  },
  validationRule: {
    workspace: null,
    application: null,
    objectMetadata: {
      foreignKey: 'objectMetadataId',
    },
    errorFieldMetadata: {
      foreignKey: 'errorFieldMetadataId',
    },
  },
  workflow: {
    workspace: null,
    createdBy: null,
    application: null,
  },
  workflowVersion: {
    workspace: null,
    application: null,
    coreWorkflow: {
      foreignKey: 'coreWorkflowId',
    },
  },
  agentChatChannel: {
    workspace: null,
    application: null,
  },
  agentChatChannelRole: {
    workspace: null,
    application: null,
    channel: {
      foreignKey: 'channelId',
    },
    role: {
      foreignKey: 'roleId',
    },
  },
} as const satisfies ManyToOneMetadataRelationsProperties;

// satisfies with complex mapped types involving nested generics doesn't always catch missing required keys
// oxlint-disable-next-line unused-imports/no-unused-vars
type Assertions = [
  Expect<
    AllMetadataName extends keyof typeof ALL_MANY_TO_ONE_METADATA_FOREIGN_KEY
      ? true
      : false
  >,
];
