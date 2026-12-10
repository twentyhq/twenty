import { defineLogicFunction } from 'twenty-sdk/define';

import { ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloIdentifyAccountHandler } from 'src/logic-functions/handlers/allo-identify-account-handler';

export default defineLogicFunction({
  universalIdentifier:
    ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'allo-identify-account',
  description:
    'Checks a pasted Allo API key and names the connection after the Allo team it belongs to.',
  timeoutSeconds: 10,
  handler: alloIdentifyAccountHandler,
});
