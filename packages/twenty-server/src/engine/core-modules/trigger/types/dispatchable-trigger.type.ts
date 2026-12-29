import {
  type DatabaseEventTriggerSettings,
  type TriggerOnceSettings,
  type TriggerSettings,
} from 'twenty-shared/application';

import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';

type DispatchableTriggerBase<TTarget extends TriggerTarget> = {
  universalIdentifier: string;
  applicationId: string;
  target: TTarget;
};

// TODO(@FelixMalfait): workflows keep their step filter until it is converted to a condition tree
type WorkflowStepFilter = { filter?: TriggerFilterSettings };

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence. A trigger read from a legacy store keeps the settings stored there
export type LegacyDatabaseEventTriggerSettings = DatabaseEventTriggerSettings;

export type DispatchableCronTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'CRON';
  settings: TriggerSettings<'CRON'>;
};

export type DispatchableOnceTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'ONCE';
  settings: TriggerOnceSettings;
};

export type DispatchableDatabaseEventTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'DATABASE_EVENT';
  settings: (
    | TriggerSettings<'DATABASE_EVENT'>
    | LegacyDatabaseEventTriggerSettings
  ) &
    WorkflowStepFilter;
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
  | DispatchableOnceTrigger<TTarget>
  | DispatchableDatabaseEventTrigger<TTarget>
  | DispatchableAppEventTrigger<TTarget>;
