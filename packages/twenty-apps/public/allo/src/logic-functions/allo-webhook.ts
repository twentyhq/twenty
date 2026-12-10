import { defineLogicFunction, type RoutePayload } from 'twenty-sdk/define';
import { enqueueJobs, kv } from 'twenty-sdk/logic-function';

import { ALLO_WEBHOOK_PATH } from 'src/constants/allo-webhook-path.constant';
import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-webhook',
  description:
    'Receives Allo call.completed webhooks, checks their signature and queues each finished call to be saved in Twenty.',
  timeoutSeconds: 20,
  handler: (routePayload: RoutePayload<unknown>) =>
    alloWebhookHandler({
      routePayload,
      receivedAt: Date.now(),
      keyValueStore: kv,
      enqueueJobs,
    }),
  httpRouteTriggerSettings: {
    path: ALLO_WEBHOOK_PATH,
    httpMethod: 'POST',
    isAuthRequired: false,
    forwardedRequestHeaders: [
      'webhook-id',
      'webhook-timestamp',
      'webhook-signature',
    ],
  },
});
