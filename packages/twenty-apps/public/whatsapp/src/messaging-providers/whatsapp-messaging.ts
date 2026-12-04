import { defineMessagingProvider } from 'twenty-sdk/define';

import {
  WHATSAPP_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  WHATSAPP_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  WHATSAPP_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  WHATSAPP_START_CONVERSATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineMessagingProvider({
  universalIdentifier: WHATSAPP_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-messaging',
  displayName: 'WhatsApp Messages',
  connectionProviderUniversalIdentifier:
    WHATSAPP_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  sendMessageLogicFunctionUniversalIdentifier:
    WHATSAPP_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  startConversationLogicFunctionUniversalIdentifier:
    WHATSAPP_START_CONVERSATION_UNIVERSAL_IDENTIFIER,
});
