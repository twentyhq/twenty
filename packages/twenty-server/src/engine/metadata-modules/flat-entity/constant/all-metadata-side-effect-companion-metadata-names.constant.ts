import { type AllMetadataName } from 'twenty-shared/metadata';

export const ALL_METADATA_SIDE_EFFECT_COMPANION_METADATA_NAMES = {
  workflow: [
    'workflowVersion',
    'commandMenuItem',
    'logicFunction',
    'trigger',
    'objectMetadata',
    'fieldMetadata',
    'eventMetadata',
  ],
  workflowVersion: [
    'workflow',
    'commandMenuItem',
    'logicFunction',
    'trigger',
    'objectMetadata',
    'fieldMetadata',
    'eventMetadata',
  ],
  fieldMetadata: [
    'index',
    'relatedRecordPath',
    'searchFieldMetadata',
    'validationRule',
    'view',
    'viewField',
    'viewFieldGroup',
    'viewSort',
    'pageLayoutTab',
    'pageLayoutWidget',
  ],
  objectMetadata: [
    'fieldMetadata',
    'index',
    'relatedRecordPath',
    'searchFieldMetadata',
    'validationRule',
    'view',
    'viewField',
    'viewFieldGroup',
    'pageLayout',
    'pageLayoutTab',
    'pageLayoutWidget',
    'commandMenuItem',
  ],
  fieldMetadataOption: ['pageLayoutFilter'],
  pageLayoutWidget: [
    'pageLayoutFilter',
    'pageLayoutFilterBinding',
    'fieldMetadata',
  ],
  logicFunction: [
    'trigger',
    'objectMetadata',
    'fieldMetadata',
    'eventMetadata',
  ],
  agent: ['trigger', 'objectMetadata', 'fieldMetadata', 'eventMetadata'],
  agentChatChannel: [
    'agentChatChannelRole',
    'navigationMenuItem',
    'view',
    'viewFilter',
  ],
} as const satisfies Partial<
  Record<AllMetadataName, readonly AllMetadataName[]>
>;
