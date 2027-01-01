import { type TriggerAppEventSettings } from '@/triggers/types/TriggerSettings';

export const buildDefaultAppEventTriggerSettings = (
  eventUniversalIdentifier: string,
): TriggerAppEventSettings => ({
  __typename: 'TriggerAppEventSettings',
  eventUniversalIdentifier,
  connectedAccountId: null,
  condition: null,
});
