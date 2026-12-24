import { defineConnectionProvider } from 'twenty-sdk/define';

import {
  AIRCALL_API_KEY_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  AIRCALL_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: AIRCALL_API_KEY_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: 'aircall-api-key',
  displayName: 'Aircall',
  type: 'api-key',
  scope: 'WORKSPACE',
  identifyAccountLogicFunctionUniversalIdentifier:
    AIRCALL_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
});
