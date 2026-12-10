import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_WEBHOOK_PATH } from 'src/constants/allo-webhook-route.constant';
import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-webhook',
  description:
    'Receives Allo call.completed webhooks, checks their signature and saves each finished call as a Call in Twenty, filed on the people whose phone number matches.',
  timeoutSeconds: 20,
  handler: alloWebhookHandler,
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
