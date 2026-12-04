import { defineMessagingProvider } from 'twenty-sdk/define';

import {
  LINKEDIN_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  LINKEDIN_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  LINKEDIN_START_CONVERSATION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';

export default defineMessagingProvider({
  universalIdentifier: LINKEDIN_MESSAGING_PROVIDER_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-messaging',
  displayName: 'LinkedIn Messages',
  connectionProviderUniversalIdentifier:
    LINKEDIN_CONNECTION_PROVIDER_UNIVERSAL_IDENTIFIER,
  sendMessageLogicFunctionUniversalIdentifier:
    LINKEDIN_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  startConversationLogicFunctionUniversalIdentifier:
    LINKEDIN_START_CONVERSATION_UNIVERSAL_IDENTIFIER,
});
