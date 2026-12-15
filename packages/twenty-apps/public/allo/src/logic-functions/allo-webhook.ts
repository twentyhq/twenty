import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-webhook',
  description:
    'Checks the signature of an Allo delivery and saves the call, its answer time, its recording and its summary edits in Twenty.',
  // Room to download the recording from Allo and upload it to Twenty
  timeoutSeconds: 120,
  handler: alloWebhookHandler,
});
