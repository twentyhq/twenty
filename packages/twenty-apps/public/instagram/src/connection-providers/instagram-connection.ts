import { defineConnectionProvider } from 'twenty-sdk/define';

import { INSTAGRAM_PROVIDER_NAME } from 'src/constants/instagram-provider-name.constant';
import {
  INSTAGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_CALLBACK_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: INSTAGRAM_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: INSTAGRAM_PROVIDER_NAME,
  displayName: 'Instagram',
  type: 'custom',
  scope: 'USER',
  logo: 'public/instagram-logomark.svg',
  custom: {
    authorizeLogicFunction: {
      universalIdentifier: INSTAGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER,
    },
    callbackLogicFunction: {
      universalIdentifier: INSTAGRAM_CALLBACK_UNIVERSAL_IDENTIFIER,
    },
  },
  onConnectLogicFunction: {
    universalIdentifier: INSTAGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  },
  onDisconnectLogicFunction: {
    universalIdentifier: INSTAGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  },
  checkConnectionLogicFunctionUniversalIdentifier:
    INSTAGRAM_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
});
