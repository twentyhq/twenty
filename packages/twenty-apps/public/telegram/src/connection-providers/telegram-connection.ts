import { defineConnectionProvider } from 'twenty-sdk/define';

import { TELEGRAM_PROVIDER_NAME } from 'src/constants/telegram-provider-name.constant';
import {
  TELEGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER,
  TELEGRAM_CALLBACK_UNIVERSAL_IDENTIFIER,
  TELEGRAM_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
  TELEGRAM_USER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: TELEGRAM_USER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: TELEGRAM_PROVIDER_NAME,
  displayName: 'Telegram',
  type: 'custom',
  scope: 'USER',
  logo: 'public/telegram.svg',
  custom: {
    authorizeLogicFunction: {
      universalIdentifier: TELEGRAM_AUTHORIZE_UNIVERSAL_IDENTIFIER,
    },
    callbackLogicFunction: {
      universalIdentifier: TELEGRAM_CALLBACK_UNIVERSAL_IDENTIFIER,
    },
  },
  onConnectLogicFunction: {
    universalIdentifier: TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  },
  onDisconnectLogicFunction: {
    universalIdentifier: TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  },
  checkConnectionLogicFunctionUniversalIdentifier:
    TELEGRAM_CHECK_CONNECTION_UNIVERSAL_IDENTIFIER,
});
