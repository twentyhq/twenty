import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataManyToOneRelatedMetadataNames } from 'src/engine/metadata-modules/flat-entity/types/metadata-many-to-one-related-metadata-names.type';

type MetadataRequiredForValidation = {
  [T in AllMetadataName]: Record<
    Exclude<MetadataManyToOneRelatedMetadataNames<T>, T>,
    true
  > & {
    [K in Exclude<AllMetadataName, T>]?: true;
  };
};

export type MetadataRelatedMetadataNameForValidation<
  T extends AllMetadataName,
> = keyof (typeof ALL_METADATA_REQUIRED_METADATA_FOR_VALIDATION)[T];

// TODO deprecate in favor of ALL_METADATA_SERIALIZED_RELATION
export const ALL_METADATA_REQUIRED_METADATA_FOR_VALIDATION = {
  fieldMetadata: {
    objectMetadata: true,
  },
  objectMetadata: {
    fieldMetadata: true,
  },
  view: {
    fieldMetadata: true,
    objectMetadata: true,
  },
  viewField: {
    view: true,
    fieldMetadata: true,
    fieldMetadataOption: true,
    objectMetadata: true,
    viewFieldGroup: true,
  },
  viewFieldGroup: {
    view: true,
  },
  index: {
    objectMetadata: true,
    fieldMetadata: true,
  },
  logicFunction: {
    permissionFlag: true,
  },
  viewFilter: {
    view: true,
    fieldMetadata: true,
    fieldMetadataOption: true,
    viewFilterGroup: true,
  },
  viewGroup: {
    fieldMetadata: true,
    view: true,
  },
  viewFilterGroup: {
    view: true,
  },
  viewSort: {
    fieldMetadata: true,
    view: true,
  },
  role: {
    roleTarget: true,
  },
  roleTarget: {
    role: true,
    agent: true,
    webhook: true,
    workflow: true,
  },
  agent: {
    role: true,
  },
  skill: {},
  commandMenuItem: {
    objectMetadata: true,
    frontComponent: true,
    pageLayout: true,
  },
  navigationMenuItem: {
    objectMetadata: true,
    view: true,
    pageLayout: true,
    agentChatChannel: true,
    workflow: true,
    agent: true,
  },
  rolePermissionFlag: {
    permissionFlag: true,
    role: true,
    roleTarget: true,
    workflow: true,
    agentChatChannel: true,
    agent: true,
    view: true,
    pageLayout: true,
  },
  roleApplication: {
    role: true,
    roleTarget: true,
  },
  permissionFlag: {
    rolePermissionFlag: true,
  },
  objectPermission: {
    role: true,
    roleTarget: true,
    objectMetadata: true,
  },
  fieldPermission: {
    role: true,
    roleTarget: true,
    objectMetadata: true,
    fieldMetadata: true,
    rowLevelPermissionPredicateGroup: true,
    rowLevelPermissionRule: true,
  },
  pageLayout: {
    objectMetadata: true,
    pageLayoutTab: true,
    pageLayoutFilter: true,
  },
  pageLayoutTab: {
    pageLayout: true,
    fieldMetadata: true,
  },
  pageLayoutFilterBinding: {
    pageLayoutFilter: true,
    pageLayoutTab: true,
    pageLayoutWidget: true,
    fieldMetadata: true,
  },
  pageLayoutFilter: {
    pageLayout: true,
    fieldMetadata: true,
    fieldMetadataOption: true,
    objectMetadata: true,
  },
  pageLayoutWidget: {
    view: true,
    objectMetadata: true,
    pageLayout: true,
    pageLayoutTab: true,
    frontComponent: true,
    fieldMetadata: true,
    commandMenuItem: true,
  },
  rowLevelPermissionPredicate: {
    fieldMetadata: true,
    objectMetadata: true,
    role: true,
    roleTarget: true,
    rowLevelPermissionPredicateGroup: true,
    rowLevelPermissionRule: true,
  },
  rowLevelPermissionPredicateGroup: {
    role: true,
    roleTarget: true,
    objectMetadata: true,
    rowLevelPermissionRule: true,
  },
  rowLevelPermissionRule: {
    role: true,
    objectMetadata: true,
  },
  frontComponent: {
    objectMetadata: true,
  },
  webhook: {},
  mcpServer: {
    connectionProvider: true,
  },
  applicationVariable: {},
  connectionProvider: {},
  messagingProvider: {
    connectionProvider: true,
    logicFunction: true,
  },
  eventMetadata: {
    objectMetadata: true,
  },
  trigger: {
    logicFunction: true,
    agent: true,
    workflow: true,
    objectMetadata: true,
    fieldMetadata: true,
    eventMetadata: true,
  },
  searchFieldMetadata: {
    objectMetadata: true,
    fieldMetadata: true,
  },
  timelineActivityType: {
    objectMetadata: true,
    fieldMetadata: true,
    frontComponent: true,
  },
  settingsMenuItem: {
    frontComponent: true,
  },
  fieldMetadataOption: {
    fieldMetadata: true,
  },
  relatedRecordPath: {
    objectMetadata: true,
    fieldMetadata: true,
  },
  validationRule: {
    objectMetadata: true,
    fieldMetadata: true,
  },
  workflow: {},
  workflowVersion: {
    workflow: true,
  },
  agentChatChannel: {},
  agentChatChannelRole: {
    agentChatChannel: true,
    role: true,
  },
} as const satisfies MetadataRequiredForValidation;
