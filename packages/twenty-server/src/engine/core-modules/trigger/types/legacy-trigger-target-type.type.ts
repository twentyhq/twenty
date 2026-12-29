import { type TriggerTargetType } from 'src/engine/core-modules/trigger/types/trigger-target.type';

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence. A conversation's triggers only ever lived in rows
export type LegacyTriggerTargetType = Exclude<
  TriggerTargetType,
  'CONVERSATION'
>;
