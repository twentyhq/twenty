import { isNonEmptyString } from '@sniptt/guards';

import { type AircallWebhookRegistration } from 'src/logic-functions/types/aircall-webhook-registration.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

export const parseAircallWebhookRegistration = (
  value: unknown,
): AircallWebhookRegistration | null => {
  if (
    !isJsonRecord(value) ||
    !isNonEmptyString(value.webhookId) ||
    !isNonEmptyString(value.token)
  ) {
    return null;
  }

  return { webhookId: value.webhookId, token: value.token };
};
