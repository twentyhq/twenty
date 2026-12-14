import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY } from 'src/logic-functions/constants/google-chat-connected-domains-kv-key';
import { GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY } from 'src/logic-functions/constants/google-chat-pending-connect-code-kv-key';
import { type GoogleChatPendingConnectCode } from 'src/logic-functions/types/google-chat-pending-connect-code.type';
import { type GoogleChatSender } from 'src/logic-functions/types/google-chat-sender.type';
import { buildGoogleChatConnectCodeKvKey } from 'src/logic-functions/utils/build-google-chat-connect-code-kv-key';
import { buildGoogleChatDomainKvKey } from 'src/logic-functions/utils/build-google-chat-domain-kv-key';
import { readGoogleChatConnectedDomains } from 'src/logic-functions/utils/read-google-chat-connected-domains';

export const connectGoogleChatDomain = async ({
  sender,
  connectCode,
}: {
  sender: Pick<GoogleChatSender, 'domainId' | 'email'>;
  connectCode: string;
}): Promise<'CONNECTED' | 'CONFLICT' | 'INVALID_CODE'> => {
  const { domainId } = sender;
  const pendingConnectCode = await kv.get<GoogleChatPendingConnectCode>(
    GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY,
  );

  if (
    !isNonEmptyString(domainId) ||
    !isDefined(pendingConnectCode) ||
    pendingConnectCode.code !== connectCode ||
    pendingConnectCode.expiresAtMs < Date.now()
  ) {
    return 'INVALID_CODE';
  }

  const domainKvKey = buildGoogleChatDomainKvKey(domainId);

  try {
    await kv.set(domainKvKey, undefined, { scope: 'SERVER' });
  } catch (error) {
    // A code is single use, but a conflict keeps it so the admin can retry after disconnecting elsewhere
    if (
      isNonEmptyString(await kv.get<string>(domainKvKey, { scope: 'SERVER' }))
    ) {
      return 'CONFLICT';
    }

    throw error;
  }

  const connectedDomains = await readGoogleChatConnectedDomains();

  await kv.set(GOOGLE_CHAT_CONNECTED_DOMAINS_KV_KEY, [
    ...connectedDomains.filter(
      (connectedDomain) => connectedDomain.domainId !== domainId,
    ),
    {
      domainId,
      connectedByEmail: sender.email,
      connectedAt: new Date().toISOString(),
    },
  ]);
  await kv.delete(buildGoogleChatConnectCodeKvKey(connectCode), {
    scope: 'SERVER',
  });
  await kv.delete(GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY);

  return 'CONNECTED';
};
