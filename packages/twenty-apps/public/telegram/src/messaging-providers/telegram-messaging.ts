import { defineMessagingProvider } from 'twenty-sdk/define';

import {
  TELEGRAM_USER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  TELEGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  TELEGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineMessagingProvider({
  universalIdentifier: TELEGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: 'telegram-messaging',
  displayName: 'Telegram Messages',
  connectionProviderUniversalIdentifier:
    TELEGRAM_USER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  sendMessageLogicFunctionUniversalIdentifier:
    TELEGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
});
