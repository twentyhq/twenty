import { type Trigger } from '@/triggers/types/Trigger';

export type TriggerSettings = Trigger['settings'];

export type TriggerCronSettings = Extract<
  TriggerSettings,
  { __typename: 'TriggerCronSettings' }
>;

export type TriggerDatabaseEventSettings = Extract<
  TriggerSettings,
  { __typename: 'TriggerDatabaseEventSettings' }
>;

export type TriggerAppEventSettings = Extract<
  TriggerSettings,
  { __typename: 'TriggerAppEventSettings' }
>;

export type TriggerRouteSettings = Extract<
  TriggerSettings,
  { __typename: 'TriggerRouteSettings' }
>;
