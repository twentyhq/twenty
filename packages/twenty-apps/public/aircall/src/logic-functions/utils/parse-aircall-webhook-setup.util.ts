import { isNonEmptyString } from '@sniptt/guards';
import { type RoutePayload } from 'twenty-sdk/logic-function';

import {
  AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER,
  AIRCALL_WEBHOOK_SETUP_QUERY_PARAMETER,
} from 'src/constants/aircall-webhook.constant';
import { type AircallWebhookSetup } from 'src/logic-functions/types/aircall-webhook-setup.type';

export const parseAircallWebhookSetup = (
  queryStringParameters: RoutePayload['queryStringParameters'],
): AircallWebhookSetup | null => {
  const connectedAccountId =
    queryStringParameters[AIRCALL_WEBHOOK_CONNECTION_QUERY_PARAMETER];
  const setupId = queryStringParameters[AIRCALL_WEBHOOK_SETUP_QUERY_PARAMETER];

  return isNonEmptyString(connectedAccountId) && isNonEmptyString(setupId)
    ? { connectedAccountId, setupId }
    : null;
};
