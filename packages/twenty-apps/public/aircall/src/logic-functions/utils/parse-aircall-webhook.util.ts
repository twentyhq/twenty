import { isArray, isNonEmptyString, isString } from '@sniptt/guards';

import { type AircallWebhook } from 'src/logic-functions/types/aircall-webhook.type';
import { isJsonRecord } from 'src/logic-functions/utils/is-json-record.util';

export const parseAircallWebhook = (value: unknown): AircallWebhook | null => {
  if (
    !isJsonRecord(value) ||
    !isNonEmptyString(value.webhook_id) ||
    !isNonEmptyString(value.url) ||
    !isNonEmptyString(value.token) ||
    !isArray(value.events)
  ) {
    return null;
  }

  return {
    id: value.webhook_id,
    url: value.url,
    token: value.token,
    isActive: value.active === true,
    events: value.events.filter(isString),
  };
};
