import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookResolverHandler } from 'src/logic-functions/handlers/allo-webhook-resolver-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-webhook-resolver',
  description:
    'Routes an Allo webhook delivery to the workspace of the connection named in its address.',
  timeoutSeconds: 15,
  handler: alloWebhookResolverHandler,
  serverRouteTriggerSettings: {
    httpMethods: ['POST'],
    forwardedRequestHeaders: [
      'webhook-id',
      'webhook-timestamp',
      'webhook-signature',
    ],
  },
});
