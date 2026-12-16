import { defineAgent } from 'twenty-sdk/define';

import {
  DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
  GOOGLE_CHAT_ASSISTANT_AGENT_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { DEFAULT_GOOGLE_CHAT_ASSISTANT_PROMPT } from 'src/logic-functions/constants/default-google-chat-assistant-prompt';

export default defineAgent({
  universalIdentifier: GOOGLE_CHAT_ASSISTANT_AGENT_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-assistant',
  label: 'Google Chat Assistant',
  icon: 'IconMessage',
  description:
    'Conversational CRM assistant reached from Google Chat. Answers questions and acts on workspace data as the workspace member who made the request.',
  prompt: DEFAULT_GOOGLE_CHAT_ASSISTANT_PROMPT,
  responseFormat: { type: 'text' },
  roleUniversalIdentifier: DEFAULT_ROLE_UNIVERSAL_IDENTIFIER,
});
