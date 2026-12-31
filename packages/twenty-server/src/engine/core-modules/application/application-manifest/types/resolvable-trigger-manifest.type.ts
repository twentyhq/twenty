import {
  type AgentTriggerManifest,
  type DatabaseEventTriggerSettings,
  type EventTriggerManifestSettings,
  type TriggerManifestDefinition,
} from 'twenty-shared/application';

type ResolvableTriggerManifestTarget =
  | {
      logicFunctionUniversalIdentifier: string;
      agentUniversalIdentifier?: undefined;
      targetSettings?: undefined;
    }
  | {
      agentUniversalIdentifier: string;
      logicFunctionUniversalIdentifier?: undefined;
      targetSettings: Pick<
        AgentTriggerManifest,
        'instructions' | 'conversation'
      >;
    };

// A trigger to sync, as its logic function or agent declares it
export type ResolvableTriggerManifest = ResolvableTriggerManifestTarget & {
  universalIdentifier: string;
  isActive?: boolean;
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
