import { defineConnectionProvider } from 'twenty-sdk/define';

import { ALLO_PROVIDER_NAME } from 'src/constants/allo-provider-name.constant';
import {
  ALLO_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: ALLO_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: ALLO_PROVIDER_NAME,
  displayName: 'Allo',
  type: 'api-key',
  scope: 'WORKSPACE',
  identifyAccountLogicFunctionUniversalIdentifier:
    ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
});
