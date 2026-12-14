import { defineConnectionProvider } from 'twenty-sdk/define';

import { ALLO_CONNECTION_PROVIDER_NAME } from 'src/constants/allo-connection-provider-name.constant';
import {
  ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  ALLO_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: ALLO_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: ALLO_CONNECTION_PROVIDER_NAME,
  displayName: 'Allo',
  type: 'api-key',
  scope: 'WORKSPACE',
  identifyAccountLogicFunctionUniversalIdentifier:
    ALLO_IDENTIFY_ACCOUNT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  onConnectLogicFunctionUniversalIdentifier:
    ALLO_REGISTER_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  onDisconnectLogicFunctionUniversalIdentifier:
    ALLO_DISCONNECT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  checkConnectionLogicFunctionUniversalIdentifier:
    ALLO_CHECK_CONNECTION_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
});
