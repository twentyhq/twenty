import { type TriggerCronSettings } from '@/triggers/types/TriggerSettings';

export const buildDefaultCronTriggerSettings = (
  pattern: string,
): TriggerCronSettings => ({
  __typename: 'TriggerCronSettings',
  pattern,
  spreadMs: null,
});
