import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloDisconnectHandler } from 'src/logic-functions/handlers/allo-disconnect-handler';

export default defineLogicFunction({
  universalIdentifier: ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-disconnect',
  description:
    'Deletes the Allo webhook of a disconnected or removed Allo connection and forgets its signing secret.',
  timeoutSeconds: 20,
  handler: alloDisconnectHandler,
});
