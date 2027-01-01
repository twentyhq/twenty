import { type TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE } from 'src/engine/metadata-modules/trigger/schemas/trigger-settings-input.schema';

// Only a conversation schedules a trigger that fires once
export type AuthorableTriggerType =
  keyof typeof TRIGGER_SETTINGS_INPUT_SCHEMA_BY_TYPE;
