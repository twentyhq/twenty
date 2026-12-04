import { kv } from 'twenty-sdk/logic-function';

import { getWhatsappStartedChatKvKey } from 'src/logic-functions/utils/get-whatsapp-started-chat-kv-key.util';

// Never throws: the message is already sent, and failing would make the platform send it again on retry
export const markWhatsappChatStartedInTwenty = async ({
  connectedAccountId,
  chatId,
}: {
  connectedAccountId: string;
  chatId: string;
}): Promise<void> => {
  try {
    await kv.set(
      getWhatsappStartedChatKvKey({ connectedAccountId, chatId }),
      true,
    );
  } catch (error) {
    console.error(
      `[whatsapp] chat ${chatId} started but not marked, its replies may be skipped: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
