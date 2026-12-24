import { defineLogicFunction } from 'twenty-sdk/define';

import { FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { firefliesSyncWebhookEventHandler } from 'src/logic-functions/handlers/fireflies-sync-webhook-event-handler';

export default defineLogicFunction({
  universalIdentifier:
    FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'fireflies-sync-webhook-event',
  description:
    'Fetches the transcript or summary announced by a Fireflies webhook event and upserts its CallRecording.',
  timeoutSeconds: 300,
  handler: firefliesSyncWebhookEventHandler,
});
