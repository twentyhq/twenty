import { defineLogicFunction } from 'twenty-sdk/define';

import { AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { aircallWebhookHandler } from 'src/logic-functions/handlers/aircall-webhook-handler';

export default defineLogicFunction({
  universalIdentifier: AIRCALL_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-webhook',
  description:
    'Checks that a webhook delivery comes from Aircall. It does not save calls yet.',
  timeoutSeconds: 20,
  handler: aircallWebhookHandler,
});
