import { isArray } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY } from 'src/logic-functions/constants/google-chat-connected-domains-kv-key';
import { type GoogleChatConnectedDomain } from 'src/logic-functions/types/google-chat-connected-domain.type';

export const readGoogleChatConnectedDomains = async (): Promise<
  GoogleChatConnectedDomain[]
> => {
  const connectedDomains = await kv.get<GoogleChatConnectedDomain[]>(
    GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY,
  );

  return isArray(connectedDomains) ? connectedDomains : [];
};
