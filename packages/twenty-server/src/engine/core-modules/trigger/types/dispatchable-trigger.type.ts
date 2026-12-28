import {
  type AppEventTriggerSettings,
  type CronTriggerSettings,
  type DatabaseEventTriggerSettings,
  type TriggerOnceSettings,
} from 'twenty-shared/application';

import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';
import { type TriggerFilterSettings } from 'src/modules/workflow/workflow-trigger/automated-trigger/constants/automated-trigger-settings';

type DispatchableTriggerBase<TTarget extends TriggerTarget> = {
  // Stable across edits: cron spread hashes it
  universalIdentifier: string;
  applicationId: string;
  target: TTarget;
};

export type DispatchableCronTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'CRON';
  settings: CronTriggerSettings;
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
  settings: DatabaseEventTriggerSettings & { filter?: TriggerFilterSettings };
};

export type DispatchableAppEventTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'APP_EVENT';
  settings: AppEventTriggerSettings & {
    connectedAccountId?: string;
    filter?: TriggerFilterSettings;
  };
};

export type DispatchableTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> =
  | DispatchableCronTrigger<TTarget>
  | DispatchableOnceTrigger<TTarget>
  | DispatchableDatabaseEventTrigger<TTarget>
  | DispatchableAppEventTrigger<TTarget>;
