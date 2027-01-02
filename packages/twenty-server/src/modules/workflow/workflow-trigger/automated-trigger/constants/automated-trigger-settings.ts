import { type StepFilter, type StepFilterGroup } from 'twenty-shared/types';

export type TriggerFilterSettings = {
  stepFilters: StepFilter[];
  stepFilterGroups: StepFilterGroup[];
};

export type DatabaseEventTriggerSettings = {
  eventName: string;
  filter?: TriggerFilterSettings;
  // Only read on the updated and upserted events
  fields?: string[];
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
