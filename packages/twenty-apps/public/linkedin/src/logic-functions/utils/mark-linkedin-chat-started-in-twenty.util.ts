import { kv } from 'twenty-sdk/logic-function';

import { getLinkedinStartedChatKvKey } from 'src/logic-functions/utils/get-linkedin-started-chat-kv-key.util';

// Never throws: the message is already sent, and failing would make the platform send it again on retry
export const markLinkedinChatStartedInTwenty = async ({
  connectedAccountId,
  chatId,
}: {
  connectedAccountId: string;
  chatId: string;
}): Promise<void> => {
  try {
    await kv.set(
      getLinkedinStartedChatKvKey({ connectedAccountId, chatId }),
      true,
    );
  } catch (error) {
    console.error(
      `[linkedin] chat ${chatId} started but not marked, its replies may be skipped: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
