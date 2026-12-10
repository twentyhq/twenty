import { defineLogicFunction } from 'twenty-sdk/define';
import { getConnection, kv } from 'twenty-sdk/logic-function';

import { ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloDisconnectHandler } from 'src/logic-functions/handlers/allo-disconnect-handler';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';
import { createAlloApiClient } from 'src/logic-functions/utils/create-allo-api-client.util';

export default defineLogicFunction({
  universalIdentifier: ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-disconnect',
  description:
    'Deletes the Allo webhook of a disconnected or removed Allo connection and forgets its signing secret.',
  timeoutSeconds: 20,
  handler: (payload: AlloConnectionHookPayload) =>
    alloDisconnectHandler({
      payload,
      getConnection,
      createAlloApiClient: (apiKey) => createAlloApiClient({ apiKey }),
      keyValueStore: kv,
    }),
});
