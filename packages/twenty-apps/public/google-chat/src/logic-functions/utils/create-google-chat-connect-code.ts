import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS } from 'src/logic-functions/constants/google-chat-connect-code-lifetime-ms';
import { GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY } from 'src/logic-functions/constants/google-chat-pending-connect-code-kv-key';
import { type GoogleChatPendingConnectCode } from 'src/logic-functions/types/google-chat-pending-connect-code.type';
import { buildGoogleChatConnectCodeKvKey } from 'src/logic-functions/utils/build-google-chat-connect-code-kv-key';
import { generateGoogleChatConnectCode } from 'src/logic-functions/utils/generate-google-chat-connect-code';

export const createGoogleChatConnectCode =
  async (): Promise<GoogleChatPendingConnectCode> => {
    const previousConnectCode = await kv.get<GoogleChatPendingConnectCode>(
      GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY,
    );

    if (isDefined(previousConnectCode)) {
      await kv.delete(
        buildGoogleChatConnectCodeKvKey(previousConnectCode.code),
        { scope: 'SERVER' },
      );
    }

    const pendingConnectCode = {
      code: generateGoogleChatConnectCode(),
      expiresAtMs: Date.now() + GOOGLE_CHAT_CONNECT_CODE_LIFETIME_MS,
    };

    // The server claim lets the events route find this workspace from the code alone
    await kv.set(
      buildGoogleChatConnectCodeKvKey(pendingConnectCode.code),
      undefined,
      { scope: 'SERVER' },
    );
    await kv.set(GOOGLE_CHAT_PENDING_CONNECT_CODE_KV_KEY, pendingConnectCode);

    return pendingConnectCode;
  };
