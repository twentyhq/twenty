import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloBackfillCallsHandler } from 'src/logic-functions/handlers/allo-backfill-calls-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-backfill-calls',
  description:
    'Imports one page of the Allo calls made before the connection, then queues the next page.',
  timeoutSeconds: 900,
  handler: alloBackfillCallsHandler,
});
