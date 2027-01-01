import {
  type TriggerOnceSettings,
  type TriggerSettings,
} from 'twenty-shared/application';

import { type TriggerTarget } from 'src/engine/core-modules/trigger/types/trigger-target.type';

type DispatchableTriggerBase<TTarget extends TriggerTarget> = {
  universalIdentifier: string;
  applicationId: string;
  target: TTarget;
};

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
  settings: TriggerSettings<'DATABASE_EVENT'>;
};

export type DispatchableAppEventTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> = DispatchableTriggerBase<TTarget> & {
  type: 'APP_EVENT';
  settings: TriggerSettings<'APP_EVENT'>;
};

export type DispatchableTrigger<
  TTarget extends TriggerTarget = TriggerTarget,
> =
  | DispatchableCronTrigger<TTarget>
  | DispatchableOnceTrigger<TTarget>
  | DispatchableDatabaseEventTrigger<TTarget>
  | DispatchableAppEventTrigger<TTarget>;
