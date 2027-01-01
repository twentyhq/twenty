import {
  type TriggerSettings,
  type TriggerType,
  type UniversalTriggerSettings,
} from 'twenty-shared/application';

export const isTriggerOfType = <
  TTrigger extends { type: TriggerType },
  TTriggerType extends TriggerType,
>(
  trigger: TTrigger,
  type: TTriggerType,
): trigger is TTrigger & {
  type: TTriggerType;
  settings: TriggerSettings<TTriggerType>;
  universalSettings: UniversalTriggerSettings<TTriggerType>;
} => trigger.type === type;
