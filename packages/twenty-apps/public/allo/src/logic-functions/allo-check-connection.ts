import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloCheckConnectionHandler } from 'src/logic-functions/handlers/allo-check-connection-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-check-connection',
  description:
    'Tells an admin when Allo is not sending calls to Twenty for an Allo connection, or when Allo refuses its API key.',
  timeoutSeconds: 10,
  handler: alloCheckConnectionHandler,
});
