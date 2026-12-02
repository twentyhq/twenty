import { defineConnectionProvider } from 'twenty-sdk/define';

import {
  TELEGRAM_LOGIN_CLIENT_ID_SERVER_VARIABLE_NAME,
  TELEGRAM_LOGIN_CLIENT_SECRET_SERVER_VARIABLE_NAME,
  TELEGRAM_LOGIN_ISSUER,
  TELEGRAM_USER_CONNECTION_PROVIDER_NAME,
} from 'src/constants/telegram-login';
import {
  TELEGRAM_IDENTIFY_ACCOUNT_UNIVERSAL_IDENTIFIER,
  TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  TELEGRAM_USER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineConnectionProvider({
  universalIdentifier: TELEGRAM_USER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: TELEGRAM_USER_CONNECTION_PROVIDER_NAME,
  displayName: 'Telegram',
  type: 'oauth',
  scope: 'USER',
  oauth: {
    authorizationEndpoint: `${TELEGRAM_LOGIN_ISSUER}/auth`,
    tokenEndpoint: `${TELEGRAM_LOGIN_ISSUER}/token`,
    // telegram:bot_access lets the bot message a member who never pressed Start.
    scopes: ['openid', 'profile', 'telegram:bot_access'],
    clientIdVariable: TELEGRAM_LOGIN_CLIENT_ID_SERVER_VARIABLE_NAME,
    clientSecretVariable: TELEGRAM_LOGIN_CLIENT_SECRET_SERVER_VARIABLE_NAME,
    tokenRequestContentType: 'form-urlencoded',
    usePkce: true,
  },
  identifyAccountLogicFunction: {
    universalIdentifier: TELEGRAM_IDENTIFY_ACCOUNT_UNIVERSAL_IDENTIFIER,
  },
  onConnectLogicFunction: {
    universalIdentifier: TELEGRAM_ON_CONNECT_UNIVERSAL_IDENTIFIER,
  },
  onDisconnectLogicFunction: {
    universalIdentifier: TELEGRAM_ON_DISCONNECT_UNIVERSAL_IDENTIFIER,
  },
});
