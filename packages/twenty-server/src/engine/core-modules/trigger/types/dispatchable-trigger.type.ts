import {
  type TriggerSettings,
  type TriggerType,
} from 'twenty-shared/application';

import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

// A route answers requests, so it is never dispatched
export type DispatchableTriggerType = Exclude<TriggerType, 'ROUTE'>;

export type DispatchableTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
  TTriggerType extends DispatchableTriggerType = DispatchableTriggerType,
> = {
  [TType in TTriggerType]: Pick<
    FlatTrigger,
    'universalIdentifier' | 'applicationId'
  > & {
    type: TType;
    settings: TriggerSettings<TType>;
    target: TTarget;
  };
}[TTriggerType];
