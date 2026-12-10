import { type StepFilter, type StepFilterGroup } from 'twenty-shared/types';

export type TriggerFilterSettings = {
  stepFilters: StepFilter[];
  stepFilterGroups: StepFilterGroup[];
};

export type BaseDatabaseEventTriggerSettings = {
  eventName: string;
  filter?: TriggerFilterSettings;
};

export type DatabaseEventTriggerSettings =
  | BaseDatabaseEventTriggerSettings
  | UpdateEventTriggerSettings
  | UpsertEventTriggerSettings;

export type UpdateEventTriggerSettings = BaseDatabaseEventTriggerSettings & {
  fields: string[];
};

export type UpsertEventTriggerSettings = BaseDatabaseEventTriggerSettings & {
  fields: string[];
};

export type CronTriggerSettings = {
  pattern: string;
};

export type AppEventTriggerSettings = {
  eventUniversalIdentifier: string;
  connectedAccountId?: string;
  filter?: TriggerFilterSettings;
};

export type AutomatedTriggerSettings =
  | AppEventTriggerSettings
  | DatabaseEventTriggerSettings
  | CronTriggerSettings;
