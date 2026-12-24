import { defineLogicFunction } from 'twenty-sdk/define';

import { AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { aircallWebhookResolverHandler } from 'src/logic-functions/handlers/aircall-webhook-resolver-handler';

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-webhook-resolver',
  description:
    'Routes an Aircall webhook delivery to the workspace of the connection named in its address.',
  timeoutSeconds: 5,
  handler: aircallWebhookResolverHandler,
  serverRouteTriggerSettings: { httpMethods: ['POST'] },
});
