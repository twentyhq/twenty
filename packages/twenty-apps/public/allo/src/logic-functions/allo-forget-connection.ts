import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_FORGET_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloForgetConnectionHandler } from 'src/logic-functions/handlers/allo-forget-connection-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_FORGET_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-forget-connection',
  description:
    'Deletes which Allo contact or company one page of people or companies was saved as for a disconnected Allo connection, then queues the next page. Stops if the connection is reconnected.',
  timeoutSeconds: 60,
  handler: alloForgetConnectionHandler,
});
