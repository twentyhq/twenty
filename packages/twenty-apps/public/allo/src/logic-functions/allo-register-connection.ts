import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  kv,
  type LogicFunctionJobFailure,
} from 'twenty-sdk/logic-function';

import { ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloRegisterConnectionFailureHandler } from 'src/logic-functions/handlers/allo-register-connection-failure-handler';
import { alloRegisterConnectionHandler } from 'src/logic-functions/handlers/allo-register-connection-handler';
import { type AlloConnectionHookPayload } from 'src/logic-functions/types/allo-connection-hook-payload.type';
import { createAlloApiClient } from 'src/logic-functions/utils/create-allo-api-client.util';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-register-connection',
  description:
    'Registers the Allo webhook that sends call.completed to Twenty for a new or reconnected Allo connection, and stores its signing secret.',
  timeoutSeconds: 60,
  handler: (payload: AlloConnectionHookPayload) =>
    alloRegisterConnectionHandler({
      payload,
      functionsUrl: process.env.TWENTY_FUNCTIONS_URL,
      apiUrl: process.env.TWENTY_API_URL,
      getConnection,
      createAlloApiClient: (apiKey) => createAlloApiClient({ apiKey }),
      keyValueStore: kv,
    }),
  onJobFailure: (failure: LogicFunctionJobFailure<AlloConnectionHookPayload>) =>
    alloRegisterConnectionFailureHandler({
      failure,
      keyValueStore: kv,
    }),
});
