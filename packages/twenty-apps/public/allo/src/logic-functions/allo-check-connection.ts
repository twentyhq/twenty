import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type CheckConnectionPayload,
  getConnection,
  kv,
} from 'twenty-sdk/logic-function';

import { ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloCheckConnectionHandler } from 'src/logic-functions/handlers/allo-check-connection-handler';
import { createAlloApiClient } from 'src/logic-functions/utils/create-allo-api-client.util';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-check-connection',
  description:
    'Tells an admin when Allo is not sending calls to Twenty for an Allo connection, or when Allo refuses its API key.',
  timeoutSeconds: 10,
  handler: (payload: CheckConnectionPayload) =>
    alloCheckConnectionHandler({
      payload,
      applicationId: process.env.APPLICATION_ID,
      getConnection,
      createAlloApiClient: (apiKey) => createAlloApiClient({ apiKey }),
      keyValueStore: kv,
    }),
});
