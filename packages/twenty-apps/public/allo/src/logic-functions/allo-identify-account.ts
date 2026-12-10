import { defineLogicFunction } from 'twenty-sdk/define';
import { type IdentifyAccountPayload } from 'twenty-sdk/logic-function';

import { ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloIdentifyAccountHandler } from 'src/logic-functions/handlers/allo-identify-account-handler';
import { createAlloApiClient } from 'src/logic-functions/utils/create-allo-api-client.util';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-identify-account',
  description:
    'Checks a pasted Allo API key and names the connection after the Allo team it belongs to.',
  timeoutSeconds: 10,
  handler: (payload: IdentifyAccountPayload) =>
    alloIdentifyAccountHandler({
      payload,
      functionsUrl: process.env.TWENTY_FUNCTIONS_URL,
      apiUrl: process.env.TWENTY_API_URL,
      createAlloApiClient: (apiKey) => createAlloApiClient({ apiKey }),
    }),
});
