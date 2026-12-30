import {
  type TranslatableMetadataName,
  type TranslatablePropertyName,
} from 'twenty-shared/i18n';
import { type AllMetadataName } from 'twenty-shared/metadata';

import { type UnwrapWasRemovedInUpgrade } from 'src/engine/core-modules/upgrade/decorators/was-removed-in-upgrade.decorator';
import { type MetadataEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-entity.type';
import { type MetadataManyToOneJoinColumn } from 'src/engine/metadata-modules/flat-entity/types/metadata-many-to-one-join-column.type';
import { type UnusedFieldMetadataColumnName } from 'src/engine/metadata-modules/field-metadata/types/unused-field-metadata-column-name.type';
import { type UnusedObjectMetadataColumnName } from 'src/engine/metadata-modules/object-metadata/types/unused-object-metadata-column-name.type';
import { type ScalarFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/scalar-flat-entity.type';
import { type AllJsonbPropertiesWithSerializedPropertiesForMetadataName } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/constants/all-jsonb-properties-with-serialized-relation-by-metadata-name.constant';
import { type ExtractJsonbProperties } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/extract-jsonb-properties.type';
import { type ToUniversalForeignKey } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/to-universal-foreign-key.type';

type HasObjectInUnion<T> = T extends unknown
  ? T extends object
    ? true
    : false
  : never;

type UnusedMetadataColumnNameByMetadataName = {
  objectMetadata: UnusedObjectMetadataColumnName;
  fieldMetadata: UnusedFieldMetadataColumnName;
};

type UnusedMetadataColumnName<TMetadataName extends AllMetadataName> =
  TMetadataName extends keyof UnusedMetadataColumnNameByMetadataName
    ? UnusedMetadataColumnNameByMetadataName[TMetadataName]
    : never;

type MetadataEntityPropertyConfiguration<
  TMetadataName extends AllMetadataName,
> = {
  [
    K in keyof Omit<
      ScalarFlatEntity<MetadataEntity<TMetadataName>>,
      | 'id'
      | 'workspaceId'
      | 'applicationId'
      | 'universalIdentifier'
      | UnusedMetadataColumnName<TMetadataName>
    >
  ]: {
    universalProperty: K extends AllJsonbPropertiesWithSerializedPropertiesForMetadataName<TMetadataName> &
      string
      ? `universal${Capitalize<K>}`
      : K extends MetadataManyToOneJoinColumn<TMetadataName> & string
        ? ToUniversalForeignKey<K>
        : undefined;
    toStringify: K extends ExtractJsonbProperties<MetadataEntity<TMetadataName>>
      ? true
      : K extends keyof MetadataEntity<TMetadataName>
        ? NonNullable<
            UnwrapWasRemovedInUpgrade<MetadataEntity<TMetadataName>[K]>
          > extends Date
          ? false
          : HasObjectInUnion<
              UnwrapWasRemovedInUpgrade<MetadataEntity<TMetadataName>[K]>
            >
        : boolean;
    toCompare: boolean;
    isOverridable?: boolean;
  };
};

export const ALL_ENTITY_PROPERTIES_CONFIGURATION_BY_METADATA_NAME = {
  fieldMetadata: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    defaultValue: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isLabelSyncedWithName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    // not a column: compared so validators see the change, but the runner drops it before the UPDATE; the
    // actual change rides on the side-effect index create/delete
    isUnique: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isSearchable: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isAuditLogged: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    // TODO: stop comparing and writing the deprecated options column once 2.59 has run on every workspace, with its drop.
    options: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    settings: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalSettings',
    },
    formula: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    type: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isSystem: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isUIEditable: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    disabledFieldPermissionActions: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    isNullable: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    relationTargetFieldMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'relationTargetFieldMetadataUniversalIdentifier',
    },
    relationTargetObjectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'relationTargetObjectMetadataUniversalIdentifier',
    },
    morphId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  objectMetadata: {
    dataSourceId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    openRecordIn: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    color: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isLabelSyncedWithName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    labelPlural: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    labelSingular: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    namePlural: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    nameSingular: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    labelIdentifierFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      // @ts-expect-error remove once https://github.com/twentyhq/core-team-issues/issues/2172 has been resolved
      universalProperty: 'labelIdentifierFieldMetadataUniversalIdentifier',
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    isRemote: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isSystem: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isUIEditable: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    disabledObjectPermissionActions: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    isUICreatable: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isAuditLogged: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isSearchable: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    duplicateCriteria: {
      toCompare: false,
      toStringify: true,
      universalProperty: undefined,
    },
    shortcut: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    imageIdentifierFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      // @ts-expect-error remove once https://github.com/twentyhq/core-team-issues/issues/2172 has been resolved
      universalProperty: 'imageIdentifierFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    targetTableName: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  view: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    key: { toCompare: false, toStringify: false, universalProperty: undefined },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdByUserWorkspaceId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    name: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    type: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isCompact: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    openRecordIn: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    kanbanAggregateOperation: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    kanbanAggregateOperationFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty:
        'kanbanAggregateOperationFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    anyFieldFilterValue: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    presetFilter: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    calendarLayout: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    calendarFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'calendarFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    calendarEndFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'calendarEndFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    listPinnedFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'listPinnedFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    isPrivate: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    mainGroupByFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'mainGroupByFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    shouldHideEmptyGroups: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    shouldDisplayGroupsAsTabs: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    kanbanColumnWidth: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    groupLoadLimit: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalOverrides',
    },
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  viewFieldGroup: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    name: {
      toStringify: false,
      universalProperty: undefined,
      toCompare: true,
      isOverridable: true,
    },
    position: {
      toStringify: false,
      universalProperty: undefined,
      toCompare: true,
      isOverridable: true,
    },
    isVisible: {
      toStringify: false,
      universalProperty: undefined,
      toCompare: true,
      isOverridable: true,
    },
    isCollapsedByDefault: {
      toStringify: false,
      universalProperty: undefined,
      toCompare: true,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    deletedAt: {
      toStringify: false,
      universalProperty: undefined,
      toCompare: false,
    },
    createdAt: {
      toCompare: false,
      universalProperty: undefined,
      toStringify: false,
    },
    updatedAt: {
      toCompare: false,
      universalProperty: undefined,
      toStringify: false,
    },
    viewId: {
      toCompare: true,
      universalProperty: 'viewUniversalIdentifier',
      toStringify: false,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
  },
  viewField: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isCanonical: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isVisible: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    size: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    aggregateOperation: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    viewFieldGroupId: {
      toStringify: false,
      universalProperty: 'viewFieldGroupUniversalIdentifier',
      toCompare: true,
      isOverridable: true,
    },
    relationTargetFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'relationTargetFieldMetadataUniversalIdentifier',
    },
    relationScope: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalRelationScope',
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    conditionalAvailability: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    fieldMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    viewId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'viewUniversalIdentifier',
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalOverrides',
    },
  },
  viewGroup: {
    isVisible: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    fieldValue: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    viewId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'viewUniversalIdentifier',
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
  },
  index: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    indexType: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    indexWhereClause: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isUnique: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  logicFunction: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    timeoutSeconds: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    jobFailureHandlerName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    retryLimit: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    requiredPermissionFlagUniversalIdentifiers: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    checksum: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    sourceHandlerPath: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    handlerName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isBuildUpToDate: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    executionMode: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    cronTriggerSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    databaseEventTriggerSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    httpRouteTriggerSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    serverRouteTriggerSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    toolTriggerSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    workflowActionTriggerSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    appEventTriggerSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    builtHandlerPath: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  viewFilter: {
    viewId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'viewUniversalIdentifier',
    },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    fieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    operand: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    value: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    viewFilterGroupId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'viewFilterGroupUniversalIdentifier',
      isOverridable: true,
    },
    positionInViewFilterGroup: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    subFieldName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    relationTargetFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'relationTargetFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalOverrides',
    },
  },
  role: {
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: { toCompare: true, toStringify: false, universalProperty: undefined },
    canUpdateAllSettings: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canAccessAllTools: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canAccessAllInboxChannels: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canAccessAllApplications: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canReadAllObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canCreateAllObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canUpdateAllObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canSoftDeleteAllObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canDestroyAllObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canBeAssignedToUsers: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canBeAssignedToAgents: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canBeAssignedToApiKeys: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canBeAssignedToApplications: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isEditable: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  roleTarget: {
    roleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    isSystemSideEffect: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    userWorkspaceId: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    apiKeyId: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    webhookId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'webhookUniversalIdentifier',
    },
    workflowId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'workflowUniversalIdentifier',
    },
    targetApplicationId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    agentId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'agentUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  agent: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    avatarColor: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    avatarShape: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    avatarFace: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    prompt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    modelId: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    responseFormat: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    modelConfiguration: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    humanReview: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    triggers: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    isSystem: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isPrivate: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdByUserWorkspaceId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  pageLayout: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    type: { toCompare: true, toStringify: false, universalProperty: undefined },
    objectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    defaultTabToFocusOnMobileAndSidePanelId: {
      toCompare: true,
      toStringify: false,
      universalProperty:
        'defaultTabToFocusOnMobileAndSidePanelUniversalIdentifier',
    },
    isFirstTabPinned: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    width: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  pageLayoutWidget: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    title: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    type: { toCompare: true, toStringify: false, universalProperty: undefined },
    objectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    gridPosition: {
      toCompare: false,
      toStringify: true,
      universalProperty: undefined,
    },
    position: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    configuration: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalConfiguration',
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    pageLayoutTabId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'pageLayoutTabUniversalIdentifier',
      isOverridable: true,
    },
    conditionalDisplay: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    conditionalAvailabilityExpression: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    conditionalAvailability: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalOverrides',
    },
  },
  pageLayoutTab: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    title: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    pageLayoutId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'pageLayoutUniversalIdentifier',
    },
    layoutMode: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    conditionalAvailability: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
  },
  pageLayoutFilter: {
    type: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    defaultValue: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    pageLayoutId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'pageLayoutUniversalIdentifier',
    },
    fieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    targetObjectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'targetObjectMetadataUniversalIdentifier',
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
  },
  pageLayoutFilterBinding: {
    pageLayoutFilterId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'pageLayoutFilterUniversalIdentifier',
    },
    pageLayoutWidgetId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'pageLayoutWidgetUniversalIdentifier',
    },
    fieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    relationTargetFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'relationTargetFieldMetadataUniversalIdentifier',
    },
    subFieldName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isActive: {
      toCompare: true,
      toStringify: false,
      isOverridable: true,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  skill: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    content: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    isSystem: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  commandMenuItem: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    shortLabel: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isPinned: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    availabilityType: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    conditionalAvailabilityExpression: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    conditionalPinnedExpression: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    conditionalAvailability: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    conditionalPinned: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    availabilityObjectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'availabilityObjectMetadataUniversalIdentifier',
      isOverridable: true,
    },
    availabilityNativePageKey: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    availabilityCoreObjectName: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    navigationTargetObjectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'navigationTargetObjectMetadataUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    frontComponentId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'frontComponentUniversalIdentifier',
    },
    engineComponentKey: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    payload: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    hotKeys: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    workflowVersionId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    coreWorkflowVersionId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    pageLayoutId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'pageLayoutUniversalIdentifier',
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalOverrides',
    },
  },
  navigationMenuItem: {
    type: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    parentId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'parentUniversalIdentifier',
    },
    name: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    link: { toCompare: true, toStringify: false, universalProperty: undefined },
    nativePageKey: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    builtInSectionKey: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    visibleItemLimit: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    conditionalAvailability: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
      isOverridable: true,
    },
    icon: { toCompare: true, toStringify: false, universalProperty: undefined },
    color: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    viewId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'viewUniversalIdentifier',
    },
    userWorkspaceId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    targetRecordId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    targetObjectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'targetObjectMetadataUniversalIdentifier',
    },
    pageLayoutId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'pageLayoutUniversalIdentifier',
    },
    agentChatChannelId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'agentChatChannelUniversalIdentifier',
    },
    workflowId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'workflowUniversalIdentifier',
    },
    agentId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'agentUniversalIdentifier',
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
  },
  rolePermissionFlag: {
    permissionFlagId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'permissionFlagUniversalIdentifier',
    },
    roleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    scope: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    workflowId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'workflowUniversalIdentifier',
    },
    inboxChannelId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'inboxChannelUniversalIdentifier',
    },
    agentId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'agentUniversalIdentifier',
    },
    flag: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  roleApplication: {
    roleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    authorizedApplicationId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    canAccessApplication: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canAccessAllPermissionFlags: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  permissionFlag: {
    key: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    permissionType: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isRelevantForUsers: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isRelevantForAgents: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isRelevantForApiKeys: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  fieldPermission: {
    roleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    objectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    fieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    rowLevelPermissionPredicateGroupId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'rowLevelPermissionPredicateGroupUniversalIdentifier',
    },
    canReadFieldValue: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canUpdateFieldValue: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    rowLevelPermissionRuleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'rowLevelPermissionRuleUniversalIdentifier',
    },
    sourceFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'sourceFieldMetadataUniversalIdentifier',
    },
  },
  objectPermission: {
    roleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    objectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    canReadObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canCreateObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canUpdateObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canSoftDeleteObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canDestroyObjectRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  rowLevelPermissionPredicate: {
    fieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    operand: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    value: { toCompare: true, toStringify: true, universalProperty: undefined },
    rowLevelPermissionPredicateGroupId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'rowLevelPermissionPredicateGroupUniversalIdentifier',
    },
    positionInRowLevelPermissionPredicateGroup: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    subFieldName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    relationFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'relationFieldMetadataUniversalIdentifier',
    },
    workspaceMemberFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'workspaceMemberFieldMetadataUniversalIdentifier',
    },
    workspaceMemberSubFieldName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    workspaceMemberRelationFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty:
        'workspaceMemberRelationFieldMetadataUniversalIdentifier',
    },
    workspaceMemberRelationFilterFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty:
        'workspaceMemberRelationFilterFieldMetadataUniversalIdentifier',
    },
    workspaceMemberRelationFilterValues: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    roleId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    rowLevelPermissionRuleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'rowLevelPermissionRuleUniversalIdentifier',
    },
  },
  rowLevelPermissionPredicateGroup: {
    logicalOperator: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    positionInRowLevelPermissionPredicateGroup: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canReadRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canCreateRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canUpdateRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canSoftDeleteRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canDestroyRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    parentRowLevelPermissionPredicateGroupId: {
      toCompare: true,
      toStringify: false,
      universalProperty:
        'parentRowLevelPermissionPredicateGroupUniversalIdentifier',
    },
    deletedAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    roleId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    rowLevelPermissionRuleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'rowLevelPermissionRuleUniversalIdentifier',
    },
  },
  rowLevelPermissionRule: {
    canReadRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canCreateRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canUpdateRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canSoftDeleteRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    canDestroyRecords: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    roleId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  viewSort: {
    direction: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    subFieldName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    fieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    relationTargetFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'relationTargetFieldMetadataUniversalIdentifier',
      isOverridable: true,
    },
    viewId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'viewUniversalIdentifier',
    },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalOverrides',
    },
  },
  viewFilterGroup: {
    viewId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'viewUniversalIdentifier',
    },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    parentViewFilterGroupId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'parentViewFilterGroupUniversalIdentifier',
      isOverridable: true,
    },
    logicalOperator: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    positionInViewFilterGroup: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalOverrides',
    },
  },
  frontComponent: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    builtComponentChecksum: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    sourceComponentPath: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    builtComponentPath: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    componentName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isHeadless: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    widgetAvailability: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalWidgetAvailability',
    },
    usesSdkClient: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  webhook: {
    targetUrl: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    operations: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    secret: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    deletedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  mcpServer: {
    name: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    url: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    connectionProviderId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'connectionProviderUniversalIdentifier',
    },
    isActive: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    tools: {
      toCompare: false,
      toStringify: true,
      universalProperty: undefined,
    },
    toolsSyncedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    toolsSyncError: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  applicationVariable: {
    key: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    value: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isSecret: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    isDeprecated: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isRequired: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    type: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    options: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    scope: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    defaultValue: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  connectionProvider: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    displayName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    logo: { toCompare: true, toStringify: false, universalProperty: undefined },
    type: { toCompare: true, toStringify: false, universalProperty: undefined },
    scope: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    oauthConfig: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    customConfig: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    oauthDiscoveryConfig: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    identifyAccountLogicFunctionUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    onConnectLogicFunctionUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    onDisconnectLogicFunctionUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    checkConnectionLogicFunctionUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  messagingProvider: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    displayName: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    connectionProviderUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    sendMessageLogicFunctionUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    markThreadAsReadLogicFunctionUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    startConversationLogicFunctionUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    conversationStyle: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  eventMetadata: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: { toCompare: true, toStringify: false, universalProperty: undefined },
    schema: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  trigger: {
    type: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    settings: {
      toCompare: true,
      toStringify: true,
      universalProperty: 'universalSettings',
    },
    isActive: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    logicFunctionId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'logicFunctionUniversalIdentifier',
    },
    agentId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'agentUniversalIdentifier',
    },
    workflowId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'workflowUniversalIdentifier',
    },
    inboxThreadId: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    targetSettings: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    expiresAt: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isPrivate: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdByUserWorkspaceId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  searchFieldMetadata: {
    isSystemSideEffect: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    fieldMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    tsVectorFieldMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'tsVectorFieldMetadataUniversalIdentifier',
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  timelineActivityType: {
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    action: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    frontComponentUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    objectUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    targetRelationFieldUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    triggerFieldUniversalIdentifiers: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    happensAtFieldUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    replacesTimelineActivityTypeUniversalIdentifier: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  settingsMenuItem: {
    frontComponentId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'frontComponentUniversalIdentifier',
    },
    title: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    scope: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    slug: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  fieldMetadataOption: {
    fieldMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'fieldMetadataUniversalIdentifier',
    },
    value: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    label: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    color: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  relatedRecordPath: {
    objectMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    firstFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'firstFieldMetadataUniversalIdentifier',
    },
    secondFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'secondFieldMetadataUniversalIdentifier',
    },
    thirdFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'thirdFieldMetadataUniversalIdentifier',
    },
    isInherent: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
      isOverridable: true,
    },
    isActive: {
      isOverridable: true,
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    overrides: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  validationRule: {
    objectMetadataId: {
      toCompare: false,
      toStringify: false,
      universalProperty: 'objectMetadataUniversalIdentifier',
    },
    errorFieldMetadataId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'errorFieldMetadataUniversalIdentifier',
    },
    name: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    description: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    tree: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    message: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isActive: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  workflow: {
    versionDefinitionHash: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    name: { toCompare: true, toStringify: false, universalProperty: undefined },
    isSystem: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    isPrivate: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    runAs: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    createdByUserWorkspaceId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    lastPublishedCoreWorkflowVersionId: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    workspaceWorkflowId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  workflowVersion: {
    isSystemSideEffect: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    status: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    triggers: {
      toCompare: true,
      toStringify: true,
      universalProperty: undefined,
    },
    steps: { toCompare: true, toStringify: true, universalProperty: undefined },
    coreWorkflowId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'coreWorkflowUniversalIdentifier',
    },
    workflowId: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  agentChatChannel: {
    name: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    icon: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    color: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    position: {
      toCompare: true,
      toStringify: false,
      universalProperty: undefined,
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
  agentChatChannelRole: {
    channelId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'channelUniversalIdentifier',
    },
    roleId: {
      toCompare: true,
      toStringify: false,
      universalProperty: 'roleUniversalIdentifier',
    },
    createdAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
    updatedAt: {
      toCompare: false,
      toStringify: false,
      universalProperty: undefined,
    },
  },
} as const satisfies {
  [P in AllMetadataName]: MetadataEntityPropertyConfiguration<P>;
};

export type MetadataEntityPropertyName<T extends AllMetadataName> =
  keyof (typeof ALL_ENTITY_PROPERTIES_CONFIGURATION_BY_METADATA_NAME)[T];

type FilterComparableKeys<TConfig> = {
  [P in keyof TConfig]: TConfig[P] extends { toCompare: true } ? P : never;
}[keyof TConfig];

export type MetadataEntityComparablePropertyName<T extends AllMetadataName> =
  FilterComparableKeys<
    (typeof ALL_ENTITY_PROPERTIES_CONFIGURATION_BY_METADATA_NAME)[T]
  >;

type FilterOverridableKeys<TConfig> = {
  [P in keyof TConfig]: TConfig[P] extends { isOverridable: true } ? P : never;
}[keyof TConfig];

export type MetadataEntityOverridablePropertyName<T extends AllMetadataName> =
  FilterOverridableKeys<
    (typeof ALL_ENTITY_PROPERTIES_CONFIGURATION_BY_METADATA_NAME)[T]
  >;

// owned by twenty-shared because the application SDK extracts against the same list at build time
export type MetadataEntityTranslatablePropertyName<T extends AllMetadataName> =
  T extends TranslatableMetadataName ? TranslatablePropertyName<T> : never;
