import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-webhook',
  description:
    'Checks the signature of an Allo delivery, saves the finished call with its answer time, transcript and summary as a Call in Twenty, and queues the import of its recording.',
  timeoutSeconds: 20,
  handler: alloWebhookHandler,
});
