import { defineMessagingProvider } from 'twenty-sdk/define';

import {
  INSTAGRAM_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  INSTAGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineMessagingProvider({
  universalIdentifier: INSTAGRAM_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: 'instagram-messaging',
  displayName: 'Instagram Messages',
  connectionProviderUniversalIdentifier:
    INSTAGRAM_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  sendMessageLogicFunctionUniversalIdentifier:
    INSTAGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
});
