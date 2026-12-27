import { type TriggerSettings } from 'twenty-shared/application';

import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';

// A trigger row that can fire: active, with every object and field it names resolved
type DispatchableTriggerBase<TTarget extends TriggerTarget> = {
  universalIdentifier: string;
  applicationId: string;
  target: TTarget;
};

// TODO: workflows keep their step filter until it is converted to a condition tree
type WorkflowStepFilter = { filter?: TriggerFilterSettings };

export type DispatchableCronTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'CRON';
  settings: TriggerSettings<'CRON'>;
};

export type DispatchableDatabaseEventTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'DATABASE_EVENT';
  settings: TriggerSettings<'DATABASE_EVENT'> & WorkflowStepFilter;
};

export type DispatchableAppEventTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'APP_EVENT';
  settings: TriggerSettings<'APP_EVENT'> & WorkflowStepFilter;
};

export type DispatchableTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> =
  | DispatchableCronTrigger<TTarget>
  | DispatchableDatabaseEventTrigger<TTarget>
  | DispatchableAppEventTrigger<TTarget>;
