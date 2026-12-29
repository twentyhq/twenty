import {
  type DatabaseEventTriggerSettings,
  type EventTriggerManifestSettings,
  type TriggerManifest,
  type TriggerManifestDefinition,
} from 'twenty-shared/application';

// A trigger to sync, declared with defineTrigger or inline on its target
export type ResolvableTriggerManifest = Pick<
  TriggerManifest,
  | 'universalIdentifier'
  | 'isActive'
  | 'logicFunctionUniversalIdentifier'
  | 'agentUniversalIdentifier'
  | 'targetSettings'
> & {
  // Names the declaration in error messages
  subject: string;
  definition:
    | Exclude<TriggerManifestDefinition, { type: 'EVENT' }>
    // TODO: remove DatabaseEventTriggerSettings with its legacy manifest form
    | {
        type: 'EVENT';
        settings: EventTriggerManifestSettings | DatabaseEventTriggerSettings;
      };
};
