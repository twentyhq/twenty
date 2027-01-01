import { type AllMetadataName } from 'twenty-shared/metadata';
import { type Expect } from 'twenty-shared/testing';

import { type AllJsonbPropertiesWithSerializedPropertiesForMetadataName } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/constants/all-jsonb-properties-with-serialized-relation-by-metadata-name.constant';

type MetadataSerializedRelationProperties = {
  [TSourceMetadataName in AllMetadataName]: [
    AllJsonbPropertiesWithSerializedPropertiesForMetadataName<TSourceMetadataName>,
  ] extends [never]
    ? // oxlint-disable-next-line typescript/no-empty-object-type
      {}
    : Partial<Record<AllMetadataName, true>>;
};

export type MetadataSerializedRelatedMetadataName<T extends AllMetadataName> =
  keyof (typeof ALL_METADATA_SERIALIZED_RELATION)[T];

export const ALL_METADATA_SERIALIZED_RELATION = {
  agent: {},
  skill: {},
  commandMenuItem: {},
  navigationMenuItem: {},
  fieldMetadata: {
    fieldMetadata: true,
  },
  objectMetadata: {},
  view: {},
  viewField: {
    fieldMetadata: true,
  },
  viewFieldGroup: {},
  viewFilter: {},
  viewGroup: {},
  index: {},
  logicFunction: {},
  role: {},
  roleTarget: {},
  rolePermissionFlag: {},
  roleApplication: {},
  permissionFlag: {},
  objectPermission: {},
  fieldPermission: {},
  pageLayout: {},
  pageLayoutTab: {},
  pageLayoutFilter: {},
  pageLayoutFilterBinding: {},
  pageLayoutWidget: {
    fieldMetadata: true,
    view: true,
    viewFieldGroup: true,
    frontComponent: true,
  },
  rowLevelPermissionPredicate: {},
  rowLevelPermissionPredicateGroup: {},
  rowLevelPermissionRule: {},
  viewFilterGroup: {},
  viewSort: {},
  frontComponent: {
    objectMetadata: true,
  },
  webhook: {},
  mcpServer: {},
  applicationVariable: {},
  connectionProvider: {},
  messagingProvider: {},
  eventMetadata: {},
  trigger: {
    objectMetadata: true,
    fieldMetadata: true,
  },
  timelineActivityType: {},
  fieldMetadataOption: {},
  relatedRecordPath: {},
  validationRule: {},
  searchFieldMetadata: {},
  settingsMenuItem: {},
  workflow: {},
  workflowVersion: {},
  agentChatChannel: {},
  agentChatChannelRole: {},
} as const satisfies MetadataSerializedRelationProperties;

// satisfies with complex mapped types involving nested generics doesn't always catch missing required keys
// oxlint-disable-next-line unused-imports/no-unused-vars
type Assertions = [
  Expect<
    AllMetadataName extends keyof typeof ALL_METADATA_SERIALIZED_RELATION
      ? true
      : false
  >,
];
