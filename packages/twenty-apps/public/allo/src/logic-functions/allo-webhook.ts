import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-webhook',
  description:
    'Checks the signature of an Allo call.completed delivery and saves the finished call as a Call in Twenty.',
  timeoutSeconds: 20,
  handler: alloWebhookHandler,
});
