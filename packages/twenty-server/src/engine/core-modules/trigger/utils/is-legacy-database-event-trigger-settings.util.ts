import {
  type DispatchableDatabaseEventTrigger,
  type LegacyDatabaseEventTriggerSettings,
} from 'src/engine/core-modules/trigger/types/dispatchable-trigger.type';

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence
export const isLegacyDatabaseEventTriggerSettings = (
  settings: DispatchableDatabaseEventTrigger['settings'],
): settings is LegacyDatabaseEventTriggerSettings => 'eventName' in settings;
