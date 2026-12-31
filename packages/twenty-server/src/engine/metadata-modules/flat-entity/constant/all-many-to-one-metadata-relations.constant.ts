import { type AllMetadataName } from 'twenty-shared/metadata';
import { type Expect } from 'twenty-shared/testing';
import { type Relation } from 'typeorm';

import { type ALL_MANY_TO_ONE_METADATA_FOREIGN_KEY } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-foreign-key.constant';
import { type ALL_ONE_TO_MANY_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-one-to-many-metadata-relations.constant';
import { type ExtractEntityManyToOneEntityRelationProperties } from 'src/engine/metadata-modules/flat-entity/types/extract-entity-many-to-one-entity-relation-properties.type';
import { type FromMetadataEntityToMetadataName } from 'src/engine/metadata-modules/flat-entity/types/from-metadata-entity-to-metadata-name.type';
import { type MetadataEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-entity.type';
import { type SyncableEntity } from 'src/engine/workspace-manager/types/syncable-entity.interface';
import { type ToUniversalForeignKey } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/to-universal-foreign-key.type';

type FromRelationPropertyToForeignKey<
  TMetadataName extends AllMetadataName,
  TRelationProperty extends PropertyKey,
> = TRelationProperty extends keyof (typeof ALL_MANY_TO_ONE_METADATA_FOREIGN_KEY)[TMetadataName]
  ? (typeof ALL_MANY_TO_ONE_METADATA_FOREIGN_KEY)[TMetadataName][TRelationProperty] extends {
      foreignKey: infer FK extends string;
    }
    ? FK
    : never
  : never;

type ManyToOneRelationValue<
  TSourceMetadataName extends AllMetadataName,
  TRelationProperty extends ExtractEntityManyToOneEntityRelationProperties<
    MetadataEntity<TSourceMetadataName>
  >,
> =
  NonNullable<
    MetadataEntity<TSourceMetadataName>[TRelationProperty]
  > extends Relation<infer TTargetEntity extends SyncableEntity>
    ? FromMetadataEntityToMetadataName<TTargetEntity> extends infer TTargetMetadataName extends
        AllMetadataName
      ? FromRelationPropertyToForeignKey<
          TSourceMetadataName,
          TRelationProperty
        > extends infer FK
        ? {
            metadataName: TTargetMetadataName;
            foreignKey: FK;
            // TODO: make non-nullable once every relation describes an inverse property
            inverseOneToManyProperty:
              | keyof (typeof ALL_ONE_TO_MANY_METADATA_RELATIONS)[TTargetMetadataName]
              | null;
            // Read off the column: one an upgrade command leaves unset is nullable even where its relation is not
            isNullable: null extends MetadataEntity<TSourceMetadataName>[FK &
              keyof MetadataEntity<TSourceMetadataName>]
              ? true
              : false;
            universalForeignKey: ToUniversalForeignKey<FK & string>;
          }
        : never
      : never
    : null;

type ManyToOneMetadataRelationsProperties = {
  [TSourceMetadataName in AllMetadataName]: {
    [
      TRelationProperty in ExtractEntityManyToOneEntityRelationProperties<
        MetadataEntity<TSourceMetadataName>
      >
    ]: ManyToOneRelationValue<TSourceMetadataName, TRelationProperty>;
  };
};

export const ALL_MANY_TO_ONE_METADATA_RELATIONS = {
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
      metadataName: 'objectMetadata',
      foreignKey: 'availabilityObjectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'availabilityObjectMetadataUniversalIdentifier',
    },
    navigationTargetObjectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'navigationTargetObjectMetadataId',
      inverseOneToManyProperty: 'commandMenuItems',
      isNullable: true,
      universalForeignKey: 'navigationTargetObjectMetadataUniversalIdentifier',
    },
    frontComponent: {
      metadataName: 'frontComponent',
      foreignKey: 'frontComponentId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'frontComponentUniversalIdentifier',
    },
    pageLayout: {
      metadataName: 'pageLayout',
      foreignKey: 'pageLayoutId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'pageLayoutUniversalIdentifier',
    },
  },
  navigationMenuItem: {
    workspace: null,
    userWorkspace: null,
    application: null,
    targetObjectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'targetObjectMetadataId',
      inverseOneToManyProperty: 'navigationMenuItems',
      isNullable: true,
      universalForeignKey: 'targetObjectMetadataUniversalIdentifier',
    },
    parent: {
      metadataName: 'navigationMenuItem',
      foreignKey: 'parentId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'parentUniversalIdentifier',
    },
    view: {
      metadataName: 'view',
      foreignKey: 'viewId',
      inverseOneToManyProperty: 'navigationMenuItems',
      isNullable: true,
      universalForeignKey: 'viewUniversalIdentifier',
    },
    pageLayout: {
      metadataName: 'pageLayout',
      foreignKey: 'pageLayoutId',
      inverseOneToManyProperty: 'navigationMenuItems',
      isNullable: true,
      universalForeignKey: 'pageLayoutUniversalIdentifier',
    },
    inboxChannel: {
      metadataName: 'agentChatChannel',
      foreignKey: 'agentChatChannelId',
      inverseOneToManyProperty: 'navigationMenuItems',
      isNullable: true,
      universalForeignKey: 'agentChatChannelUniversalIdentifier',
    },
    workflow: {
      metadataName: 'workflow',
      foreignKey: 'workflowId',
      inverseOneToManyProperty: 'navigationMenuItems',
      isNullable: true,
      universalForeignKey: 'workflowUniversalIdentifier',
    },
    agent: {
      metadataName: 'agent',
      foreignKey: 'agentId',
      inverseOneToManyProperty: 'navigationMenuItems',
      isNullable: true,
      universalForeignKey: 'agentUniversalIdentifier',
    },
  },
  fieldMetadata: {
    object: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'fields',
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    workspace: null,
    application: null,
    relationTargetFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'relationTargetFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'relationTargetFieldMetadataUniversalIdentifier',
    },
    relationTargetObjectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'relationTargetObjectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'relationTargetObjectMetadataUniversalIdentifier',
    },
  },
  objectMetadata: {
    workspace: null,
    application: null,
  },
  view: {
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'views',
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    workspace: null,
    createdBy: null,
    application: null,
    calendarFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'calendarFieldMetadataId',
      inverseOneToManyProperty: 'calendarViews',
      isNullable: true,
      universalForeignKey: 'calendarFieldMetadataUniversalIdentifier',
    },
    calendarEndFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'calendarEndFieldMetadataId',
      inverseOneToManyProperty: 'calendarEndViews',
      isNullable: true,
      universalForeignKey: 'calendarEndFieldMetadataUniversalIdentifier',
    },
    listPinnedFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'listPinnedFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'listPinnedFieldMetadataUniversalIdentifier',
    },
    kanbanAggregateOperationFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'kanbanAggregateOperationFieldMetadataId',
      inverseOneToManyProperty: 'kanbanAggregateOperationViews',
      isNullable: true,
      universalForeignKey:
        'kanbanAggregateOperationFieldMetadataUniversalIdentifier',
    },
    mainGroupByFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'mainGroupByFieldMetadataId',
      inverseOneToManyProperty: 'mainGroupByFieldMetadataViews',
      isNullable: true,
      universalForeignKey: 'mainGroupByFieldMetadataUniversalIdentifier',
    },
  },
  viewField: {
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: 'viewFields',
      isNullable: false,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
    view: {
      metadataName: 'view',
      foreignKey: 'viewId',
      inverseOneToManyProperty: 'viewFields',
      isNullable: false,
      universalForeignKey: 'viewUniversalIdentifier',
    },
    viewFieldGroup: {
      metadataName: 'viewFieldGroup',
      foreignKey: 'viewFieldGroupId',
      inverseOneToManyProperty: 'viewFields',
      isNullable: true,
      universalForeignKey: 'viewFieldGroupUniversalIdentifier',
    },
    relationTargetFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'relationTargetFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'relationTargetFieldMetadataUniversalIdentifier',
    },
    workspace: null,
    application: null,
  },
  viewFieldGroup: {
    view: {
      metadataName: 'view',
      foreignKey: 'viewId',
      inverseOneToManyProperty: 'viewFieldGroups',
      isNullable: false,
      universalForeignKey: 'viewUniversalIdentifier',
    },
    workspace: null,
    application: null,
  },
  viewFilter: {
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: 'viewFilters',
      isNullable: false,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
    view: {
      metadataName: 'view',
      foreignKey: 'viewId',
      inverseOneToManyProperty: 'viewFilters',
      isNullable: false,
      universalForeignKey: 'viewUniversalIdentifier',
    },
    relationTargetFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'relationTargetFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'relationTargetFieldMetadataUniversalIdentifier',
    },
    viewFilterGroup: {
      metadataName: 'viewFilterGroup',
      foreignKey: 'viewFilterGroupId',
      inverseOneToManyProperty: 'viewFilters',
      isNullable: true,
      universalForeignKey: 'viewFilterGroupUniversalIdentifier',
    },
    workspace: null,
    application: null,
  },
  viewGroup: {
    view: {
      metadataName: 'view',
      foreignKey: 'viewId',
      inverseOneToManyProperty: 'viewGroups',
      isNullable: false,
      universalForeignKey: 'viewUniversalIdentifier',
    },
    workspace: null,
    application: null,
  },
  index: {
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'indexMetadatas',
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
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
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'roleTargets',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
    agent: {
      metadataName: 'agent',
      foreignKey: 'agentId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'agentUniversalIdentifier',
    },
    apiKey: null,
    webhook: {
      metadataName: 'webhook',
      foreignKey: 'webhookId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'webhookUniversalIdentifier',
    },
    workflow: {
      metadataName: 'workflow',
      foreignKey: 'workflowId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'workflowUniversalIdentifier',
    },
    targetApplication: null,
    workspace: null,
    application: null,
  },
  rolePermissionFlag: {
    workspace: null,
    application: null,
    role: {
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'rolePermissionFlags',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
    permissionFlag: {
      metadataName: 'permissionFlag',
      foreignKey: 'permissionFlagId',
      inverseOneToManyProperty: 'rolePermissionFlags',
      isNullable: false,
      universalForeignKey: 'permissionFlagUniversalIdentifier',
    },
    workflow: {
      metadataName: 'workflow',
      foreignKey: 'workflowId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'workflowUniversalIdentifier',
    },
    inboxChannel: {
      metadataName: 'agentChatChannel',
      foreignKey: 'inboxChannelId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'inboxChannelUniversalIdentifier',
    },
    agent: {
      metadataName: 'agent',
      foreignKey: 'agentId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'agentUniversalIdentifier',
    },
    view: {
      metadataName: 'view',
      foreignKey: 'viewId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'viewUniversalIdentifier',
    },
    pageLayout: {
      metadataName: 'pageLayout',
      foreignKey: 'pageLayoutId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'pageLayoutUniversalIdentifier',
    },
  },
  roleApplication: {
    workspace: null,
    application: null,
    role: {
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'roleApplications',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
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
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'objectPermissions',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'objectPermissions',
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
  },
  fieldPermission: {
    workspace: null,
    application: null,
    role: {
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'fieldPermissions',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'fieldPermissions',
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: 'fieldPermissions',
      isNullable: false,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
    rowLevelPermissionPredicateGroup: {
      metadataName: 'rowLevelPermissionPredicateGroup',
      foreignKey: 'rowLevelPermissionPredicateGroupId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey:
        'rowLevelPermissionPredicateGroupUniversalIdentifier',
    },
    rowLevelPermissionRule: {
      metadataName: 'rowLevelPermissionRule',
      foreignKey: 'rowLevelPermissionRuleId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'rowLevelPermissionRuleUniversalIdentifier',
    },
    sourceFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'sourceFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'sourceFieldMetadataUniversalIdentifier',
    },
  },
  pageLayout: {
    workspace: null,
    createdBy: null,
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'pageLayouts',
      isNullable: true,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    application: null,
    defaultTabToFocusOnMobileAndSidePanel: {
      metadataName: 'pageLayoutTab',
      foreignKey: 'defaultTabToFocusOnMobileAndSidePanelId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey:
        'defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier',
    },
  },
  pageLayoutTab: {
    workspace: null,
    pageLayout: {
      metadataName: 'pageLayout',
      foreignKey: 'pageLayoutId',
      inverseOneToManyProperty: 'tabs',
      isNullable: false,
      universalForeignKey: 'pageLayoutUniversalIdentifier',
    },
    application: null,
  },
  pageLayoutFilter: {
    workspace: null,
    pageLayout: {
      metadataName: 'pageLayout',
      foreignKey: 'pageLayoutId',
      inverseOneToManyProperty: 'filters',
      isNullable: false,
      universalForeignKey: 'pageLayoutUniversalIdentifier',
    },
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
    targetObjectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'targetObjectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'targetObjectMetadataUniversalIdentifier',
    },
    application: null,
  },
  pageLayoutFilterBinding: {
    workspace: null,
    pageLayoutFilter: {
      metadataName: 'pageLayoutFilter',
      foreignKey: 'pageLayoutFilterId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'pageLayoutFilterUniversalIdentifier',
    },
    pageLayoutWidget: {
      metadataName: 'pageLayoutWidget',
      foreignKey: 'pageLayoutWidgetId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'pageLayoutWidgetUniversalIdentifier',
    },
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
    relationTargetFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'relationTargetFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'relationTargetFieldMetadataUniversalIdentifier',
    },
    application: null,
  },
  pageLayoutWidget: {
    workspace: null,
    pageLayoutTab: {
      metadataName: 'pageLayoutTab',
      foreignKey: 'pageLayoutTabId',
      inverseOneToManyProperty: 'widgets',
      isNullable: false,
      universalForeignKey: 'pageLayoutTabUniversalIdentifier',
    },
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    application: null,
  },
  rowLevelPermissionPredicate: {
    workspace: null,
    role: {
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'rowLevelPermissionPredicates',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: 'rowLevelPermissionPredicates',
      isNullable: false,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
    relationFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'relationFieldMetadataId',
      inverseOneToManyProperty: 'relationRowLevelPermissionPredicates',
      isNullable: true,
      universalForeignKey: 'relationFieldMetadataUniversalIdentifier',
    },
    workspaceMemberFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'workspaceMemberFieldMetadataId',
      inverseOneToManyProperty: 'workspaceMemberRowLevelPermissionPredicates',
      isNullable: true,
      universalForeignKey: 'workspaceMemberFieldMetadataUniversalIdentifier',
    },
    workspaceMemberRelationFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'workspaceMemberRelationFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey:
        'workspaceMemberRelationFieldMetadataUniversalIdentifier',
    },
    workspaceMemberRelationFilterFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'workspaceMemberRelationFilterFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey:
        'workspaceMemberRelationFilterFieldMetadataUniversalIdentifier',
    },
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    rowLevelPermissionPredicateGroup: {
      metadataName: 'rowLevelPermissionPredicateGroup',
      foreignKey: 'rowLevelPermissionPredicateGroupId',
      inverseOneToManyProperty: 'rowLevelPermissionPredicates',
      isNullable: true,
      universalForeignKey:
        'rowLevelPermissionPredicateGroupUniversalIdentifier',
    },
    application: null,
    rowLevelPermissionRule: {
      metadataName: 'rowLevelPermissionRule',
      foreignKey: 'rowLevelPermissionRuleId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'rowLevelPermissionRuleUniversalIdentifier',
    },
  },
  rowLevelPermissionPredicateGroup: {
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    role: {
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'rowLevelPermissionPredicateGroups',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
    parentRowLevelPermissionPredicateGroup: {
      metadataName: 'rowLevelPermissionPredicateGroup',
      foreignKey: 'parentRowLevelPermissionPredicateGroupId',
      inverseOneToManyProperty: 'childRowLevelPermissionPredicateGroups',
      isNullable: true,
      universalForeignKey:
        'parentRowLevelPermissionPredicateGroupUniversalIdentifier',
    },
    workspace: null,
    application: null,
    rowLevelPermissionRule: {
      metadataName: 'rowLevelPermissionRule',
      foreignKey: 'rowLevelPermissionRuleId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'rowLevelPermissionRuleUniversalIdentifier',
    },
  },
  rowLevelPermissionRule: {
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'rowLevelPermissionRules',
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    role: {
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'rowLevelPermissionRules',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
    workspace: null,
    application: null,
  },
  viewFilterGroup: {
    application: null,
    parentViewFilterGroup: {
      metadataName: 'viewFilterGroup',
      foreignKey: 'parentViewFilterGroupId',
      inverseOneToManyProperty: 'childViewFilterGroups',
      isNullable: true,
      universalForeignKey: 'parentViewFilterGroupUniversalIdentifier',
    },
    view: {
      metadataName: 'view',
      foreignKey: 'viewId',
      inverseOneToManyProperty: 'viewFilterGroups',
      isNullable: false,
      universalForeignKey: 'viewUniversalIdentifier',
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
      metadataName: 'connectionProvider',
      foreignKey: 'connectionProviderId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'connectionProviderUniversalIdentifier',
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
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
      inverseOneToManyProperty: null,
      isNullable: false,
      metadataName: 'fieldMetadata',
    },
    relationTargetFieldMetadata: {
      foreignKey: 'relationTargetFieldMetadataId',
      universalForeignKey: 'relationTargetFieldMetadataUniversalIdentifier',
      inverseOneToManyProperty: null,
      isNullable: true,
      metadataName: 'fieldMetadata',
    },
    view: {
      foreignKey: 'viewId',
      universalForeignKey: 'viewUniversalIdentifier',
      inverseOneToManyProperty: 'viewSorts',
      isNullable: false,
      metadataName: 'view',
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
      metadataName: 'logicFunction',
      foreignKey: 'logicFunctionId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'logicFunctionUniversalIdentifier',
    },
    agent: {
      metadataName: 'agent',
      foreignKey: 'agentId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'agentUniversalIdentifier',
    },
    workflow: {
      metadataName: 'workflow',
      foreignKey: 'workflowId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'workflowUniversalIdentifier',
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
      metadataName: 'frontComponent',
      foreignKey: 'frontComponentId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'frontComponentUniversalIdentifier',
    },
  },
  searchFieldMetadata: {
    workspace: null,
    application: null,
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: 'searchFieldMetadatas',
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: 'searchFieldMetadatas',
      isNullable: false,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
    tsVectorFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'tsVectorFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'tsVectorFieldMetadataUniversalIdentifier',
    },
  },
  fieldMetadataOption: {
    workspace: null,
    application: null,
    fieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'fieldMetadataId',
      inverseOneToManyProperty: 'fieldMetadataOptions',
      isNullable: false,
      universalForeignKey: 'fieldMetadataUniversalIdentifier',
    },
  },
  relatedRecordPath: {
    workspace: null,
    application: null,
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    firstFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'firstFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'firstFieldMetadataUniversalIdentifier',
    },
    secondFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'secondFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'secondFieldMetadataUniversalIdentifier',
    },
    thirdFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'thirdFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'thirdFieldMetadataUniversalIdentifier',
    },
  },
  validationRule: {
    workspace: null,
    application: null,
    objectMetadata: {
      metadataName: 'objectMetadata',
      foreignKey: 'objectMetadataId',
      inverseOneToManyProperty: null,
      isNullable: false,
      universalForeignKey: 'objectMetadataUniversalIdentifier',
    },
    errorFieldMetadata: {
      metadataName: 'fieldMetadata',
      foreignKey: 'errorFieldMetadataId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'errorFieldMetadataUniversalIdentifier',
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
      metadataName: 'workflow',
      foreignKey: 'coreWorkflowId',
      inverseOneToManyProperty: null,
      isNullable: true,
      universalForeignKey: 'coreWorkflowUniversalIdentifier',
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
      metadataName: 'agentChatChannel',
      foreignKey: 'channelId',
      inverseOneToManyProperty: 'channelRoles',
      isNullable: false,
      universalForeignKey: 'channelUniversalIdentifier',
    },
    role: {
      metadataName: 'role',
      foreignKey: 'roleId',
      inverseOneToManyProperty: 'agentChatChannelRoles',
      isNullable: false,
      universalForeignKey: 'roleUniversalIdentifier',
    },
  },
} as const satisfies ManyToOneMetadataRelationsProperties;

// satisfies with complex mapped types involving nested generics doesn't always catch missing required keys
// oxlint-disable-next-line unused-imports/no-unused-vars
type Assertions = [
  Expect<
    AllMetadataName extends keyof typeof ALL_MANY_TO_ONE_METADATA_RELATIONS
      ? true
      : false
  >,
];
