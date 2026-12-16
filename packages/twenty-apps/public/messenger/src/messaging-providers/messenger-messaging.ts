import { defineMessagingProvider } from 'twenty-sdk/define';

import {
  MESSENGER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  MESSENGER_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  MESSENGER_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineMessagingProvider({
  universalIdentifier: MESSENGER_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: 'messenger-messaging',
  displayName: 'Messenger Messages',
  connectionProviderUniversalIdentifier:
    MESSENGER_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  sendMessageLogicFunctionUniversalIdentifier:
    MESSENGER_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
});
