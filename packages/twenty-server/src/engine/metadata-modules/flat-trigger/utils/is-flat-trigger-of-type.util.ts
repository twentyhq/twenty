import {
  type TriggerSettings,
  type TriggerType,
} from 'twenty-shared/application';

import { type UniversalFlatTrigger } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-trigger.type';

export const isFlatTriggerOfType = <
  TFlatTrigger extends Pick<UniversalFlatTrigger, 'type'>,
  TTriggerType extends TriggerType,
>(
  flatTrigger: TFlatTrigger,
  type: TTriggerType,
): flatTrigger is TFlatTrigger &
  UniversalFlatTrigger<TTriggerType> &
  (TFlatTrigger extends { settings: unknown }
    ? { settings: TriggerSettings<TTriggerType> }
    : unknown) => flatTrigger.type === type;
