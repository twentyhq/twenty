import { kv } from 'twenty-sdk/logic-function';

import { GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY } from 'src/logic-functions/constants/google-chat-connected-domains-kv-key';
import { buildGoogleChatDomainKvKey } from 'src/logic-functions/utils/build-google-chat-domain-kv-key';
import { readGoogleChatConnectedDomains } from 'src/logic-functions/utils/read-google-chat-connected-domains';

export const disconnectGoogleChatDomain = async (
  domainId: string,
): Promise<void> => {
  await kv.delete(buildGoogleChatDomainKvKey(domainId), { scope: 'SERVER' });

  const connectedDomains = await readGoogleChatConnectedDomains();

  await kv.set(
    GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY,
    connectedDomains.filter(
      (connectedDomain) => connectedDomain.domainId !== domainId,
    ),
  );
};
