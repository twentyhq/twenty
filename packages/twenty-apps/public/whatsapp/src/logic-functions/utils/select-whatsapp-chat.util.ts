import { kv } from 'twenty-sdk/logic-function';

import { WHATSAPP_SELECTED_CHAT_NAME_MAX_LENGTH } from 'src/constants/whatsapp-selected-chat-name-max-length.constant';
import { getWhatsappConnectionKvKey } from 'src/logic-functions/utils/get-whatsapp-connection-kv-key.util';
import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { isWhatsappChatSelected } from 'src/logic-functions/utils/is-whatsapp-chat-selected.util';
import { type WhatsappSelectedChat } from 'src/types/whatsapp-selected-chat.type';

const SELECT_WHATSAPP_CHAT_MAX_WRITES = 3;

const writeSelectedChatUntilKept = async ({
  connectedAccountId,
  chat,
}: {
  connectedAccountId: string;
  chat: WhatsappSelectedChat;
}): Promise<boolean> => {
  for (let writeCount = 0; ; writeCount++) {
    const settings = await getWhatsappSettings(connectedAccountId);

    if (isWhatsappChatSelected({ settings, chatId: chat.id })) {
      return true;
    }

    if (writeCount === SELECT_WHATSAPP_CHAT_MAX_WRITES) {
      return false;
    }

    await kv.set(
      getWhatsappConnectionKvKey({ kind: 'settings', connectedAccountId }),
      {
        ...settings,
        selectedChats: [
          ...settings.selectedChats,
          {
            id: chat.id,
            name: chat.name.slice(0, WHATSAPP_SELECTED_CHAT_NAME_MAX_LENGTH),
          },
        ],
      },
    );
  }
};

// Settings are one KV value with no atomic update: re-reading after each write
// restores a chat a concurrent write dropped. Never throws, the message is already sent.
export const selectWhatsappChat = async (args: {
  connectedAccountId: string;
  chat: WhatsappSelectedChat;
}): Promise<void> => {
  try {
    if (!(await writeSelectedChatUntilKept(args))) {
      console.error(
        `[whatsapp] chat ${args.chat.id} kept being overwritten, its replies may be skipped`,
      );
    }
  } catch (error) {
    console.error(
      `[whatsapp] chat ${args.chat.id} not selected, its replies may be skipped: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
