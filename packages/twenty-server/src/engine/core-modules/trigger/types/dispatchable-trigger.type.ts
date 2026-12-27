import {
  type DatabaseEventTriggerSettings,
  type TriggerSettings,
} from 'twenty-shared/application';

import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';

type DispatchableTriggerBase<TTarget extends TriggerTarget> = {
  universalIdentifier: string;
  applicationId: string;
  target: TTarget;
};

// TODO: remove in 2.78 with the trigger rows fence. A trigger read from a legacy store keeps the settings
// stored there, and the step filter of a workflow
export type LegacyDatabaseEventTriggerSettings = DatabaseEventTriggerSettings;

type LegacyWorkflowStepFilter = { filter?: TriggerFilterSettings };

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
  settings: (
    | TriggerSettings<'DATABASE_EVENT'>
    | LegacyDatabaseEventTriggerSettings
  ) &
    LegacyWorkflowStepFilter;
};

export type DispatchableAppEventTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'APP_EVENT';
  settings: TriggerSettings<'APP_EVENT'> & LegacyWorkflowStepFilter;
};

export type DispatchableTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> =
  | DispatchableCronTrigger<TTarget>
  | DispatchableDatabaseEventTrigger<TTarget>
  | DispatchableAppEventTrigger<TTarget>;
