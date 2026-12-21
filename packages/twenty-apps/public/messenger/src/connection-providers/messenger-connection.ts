import { defineConnectionProvider } from 'twenty-sdk/define';

import { MESSENGER_PROVIDER_NAME } from 'src/constants/messenger-unipile.constant';
import {
  MESSENGER_AUTHORIZE_UNIVERSAL_IDENTIFIER,
  MESSENGER_CALLBACK_UNIVERSAL_IDENTIFIER,
  MESSENGER_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
  MESSENGER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  MESSENGER_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  MESSENGER_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: MESSENGER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: MESSENGER_PROVIDER_NAME,
  displayName: 'Messenger',
  type: 'custom',
  scope: 'USER',
  logo: 'public/messenger-logomark.svg',
  custom: {
    authorizeLogicFunction: {
      universalIdentifier: MESSENGER_AUTHORIZE_UNIVERSAL_IDENTIFIER,
    },
    callbackLogicFunction: {
      universalIdentifier: MESSENGER_CALLBACK_UNIVERSAL_IDENTIFIER,
    },
  },
  onConnectLogicFunction: {
    universalIdentifier: MESSENGER_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  },
  onDisconnectLogicFunction: {
    universalIdentifier: MESSENGER_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  },
  checkConnectionLogicFunctionUniversalIdentifier:
    MESSENGER_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
});
