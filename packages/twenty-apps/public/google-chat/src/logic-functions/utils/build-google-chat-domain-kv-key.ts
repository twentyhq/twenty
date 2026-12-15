import { GOOGLE_CHAT_DOMAIN_KV_KEY_PREFIX } from 'src/logic-functions/constants/google-chat-domain-kv-key-prefix';

export const buildGoogleChatDomainKvKey = (domainId: string) =>
  `${GOOGLE_CHAT_DOMAIN_KV_KEY_PREFIX}:${domainId}`;
