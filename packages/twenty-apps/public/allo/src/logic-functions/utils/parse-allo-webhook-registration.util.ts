import { isNonEmptyString } from '@sniptt/guards';

import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

export const parseAlloWebhookRegistration = (
  storedValue: unknown,
): AlloWebhookRegistration | null => {
  if (
    !isJsonRecord(storedValue) ||
    !isNonEmptyString(storedValue.webhookId) ||
    !isNonEmptyString(storedValue.signingSecret)
  ) {
    return null;
  }

  return {
    webhookId: storedValue.webhookId,
    signingSecret: storedValue.signingSecret,
  };
};
