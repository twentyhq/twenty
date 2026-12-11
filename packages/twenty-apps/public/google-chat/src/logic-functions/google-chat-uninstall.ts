import { kv } from 'twenty-sdk/logic-function';
import { defineUninstallLogicFunction } from 'twenty-sdk/define';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_UNINSTALL_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY } from 'src/logic-functions/constants/google-chat-pending-connect-code-kv-key';
import { type GoogleChatPendingConnectCode } from 'src/logic-functions/types/google-chat-pending-connect-code.type';
import { buildGoogleChatConnectCodeKvKey } from 'src/logic-functions/utils/build-google-chat-connect-code-kv-key';
import { disconnectGoogleChatDomain } from 'src/logic-functions/utils/disconnect-google-chat-domain';
import { readGoogleChatConnectedDomains } from 'src/logic-functions/utils/read-google-chat-connected-domains';

export const googleChatUninstallHandler = async (): Promise<{
  releasedDomainCount: number;
}> => {
  const connectedDomains = await readGoogleChatConnectedDomains();

  for (const connectedDomain of connectedDomains) {
    await disconnectGoogleChatDomain(connectedDomain.domainId);
  }

  const pendingConnectCode = await kv.get<GoogleChatPendingConnectCode>(
    GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY,
  );

  if (isDefined(pendingConnectCode)) {
    await kv.delete(buildGoogleChatConnectCodeKvKey(pendingConnectCode.code), {
      scope: 'SERVER',
    });
  }

  return { releasedDomainCount: connectedDomains.length };
};

export default defineUninstallLogicFunction({
  universalIdentifier: GOOGLE_CHAT_UNINSTALL_UNIVERSAL_IDENTIFIER,
  name: 'google-chat-uninstall',
  description:
    'Runs when the app is uninstalled, before its metadata is deleted. Releases the server-scoped claim of every connected Google Workspace organization and of any pending connect code, so another workspace can connect them.',
  timeoutSeconds: 60,
  handler: googleChatUninstallHandler,
});
