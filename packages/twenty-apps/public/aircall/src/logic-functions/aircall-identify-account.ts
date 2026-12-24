import { defineLogicFunction } from 'twenty-sdk/define';

import { AIRCALL_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { aircallIdentifyAccountHandler } from 'src/logic-functions/handlers/aircall-identify-account-handler';

export default defineLogicFunction({
  universalIdentifier:
    AIRCALL_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  name: 'aircall-identify-account',
  description:
    'Checks a pasted Aircall API key and names the connection after the Aircall company it belongs to.',
  timeoutSeconds: 10,
  handler: aircallIdentifyAccountHandler,
});
