import { type AllMetadataName } from 'twenty-shared/metadata';

import { type MetadataEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-entity.type';
import { type ExtractJsonbProperties } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/extract-jsonb-properties.type';

// Not strictly typed: every jsonb property holding a serialized relation must be listed by hand
export const ALL_JSONB_PROPERTIES_WITH_SERIALIZED_RELATION_BY_METADATA_NAME = {
  fieldMetadata: {
    settings: 'settings',
  },
  objectMetadata: {},
  view: {
    overrides: 'overrides',
  },
  viewField: {
    overrides: 'overrides',
    relationScope: 'relationScope',
  },
  viewGroup: {},
  viewFieldGroup: {},
  viewFilter: {
    overrides: 'overrides',
  },
  viewFilterGroup: {
    overrides: 'overrides',
  },
  viewSort: {
    overrides: 'overrides',
  },
  index: {},
  role: {},
  roleTarget: {},
  rowLevelPermissionPredicate: {},
  rowLevelPermissionPredicateGroup: {},
  rowLevelPermissionRule: {},
  logicFunction: {},
  webhook: {},
  mcpServer: {},
  agent: {},
  skill: {},
  pageLayout: {},
  pageLayoutTab: {},
  pageLayoutFilter: {},
  pageLayoutFilterBinding: {},
  pageLayoutWidget: {
    configuration: 'configuration',
    overrides: 'overrides',
  },
  commandMenuItem: {
    overrides: 'overrides',
  },
  navigationMenuItem: {},
  rolePermissionFlag: {},
  roleApplication: {},
  permissionFlag: {},
  objectPermission: {},
  fieldPermission: {},
  frontComponent: {
    widgetAvailability: 'widgetAvailability',
  },
  applicationVariable: {},
  connectionProvider: {},
  messagingProvider: {},
  eventMetadata: {},
  trigger: {
    settings: 'settings',
  },
  timelineActivityType: {},
  fieldMetadataOption: {},
  relatedRecordPath: {},
  validationRule: {},
  searchFieldMetadata: {},
  agentChatChannel: {},
  agentChatChannelRole: {},
  settingsMenuItem: {},
  workflow: {},
  workflowVersion: {},
} as const satisfies {
  [P in AllMetadataName]: Partial<{
    // TODO prastoin: improve strict typing to recursively search for nested SerializedRelation
    [K in ExtractJsonbProperties<MetadataEntity<P>>]: K;
  }>;
};

export type AllJsonbPropertiesWithSerializedPropertiesForMetadataName<
  T extends AllMetadataName,
> =
  keyof (typeof ALL_JSONB_PROPERTIES_WITH_SERIALIZED_RELATION_BY_METADATA_NAME)[T];
