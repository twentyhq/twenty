import { type UniversalFlatLogicFunction } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-logic-function.type';

// TODO(@FelixMalfait): drop these columns once every instance runs from trigger rows
export const LEGACY_LOGIC_FUNCTION_TRIGGER_SETTINGS = {
  cronTriggerSettings: null,
  databaseEventTriggerSettings: null,
  appEventTriggerSettings: null,
  httpRouteTriggerSettings: null,
} as const satisfies Partial<UniversalFlatLogicFunction>;
