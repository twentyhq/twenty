import { kv } from 'twenty-sdk/logic-function';

import { WHATSAPP_SELECTED_CHAT_NAME_MAX_LENGTH } from 'src/constants/whatsapp-selected-chat-name-max-length.constant';
import { WHATSAPP_SELECTED_CHATS_MAX_COUNT } from 'src/constants/whatsapp-selected-chats-max-count.constant';
import { getWhatsappConnectionKvKey } from 'src/logic-functions/utils/get-whatsapp-connection-kv-key.util';
import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { isWhatsappChatSelected } from 'src/logic-functions/utils/is-whatsapp-chat-selected.util';
import { type WhatsappSelectedChat } from 'src/types/whatsapp-selected-chat.type';

export const selectWhatsappChat = async ({
  connectedAccountId,
  chat,
}: {
  connectedAccountId: string;
  chat: WhatsappSelectedChat;
}): Promise<void> => {
  const settings = await getWhatsappSettings(connectedAccountId);

  if (isWhatsappChatSelected({ settings, chatId: chat.id })) {
    return;
  }

  if (settings.selectedChats.length >= WHATSAPP_SELECTED_CHATS_MAX_COUNT) {
    console.warn(
      `[whatsapp] chat ${chat.id} not selected: ${connectedAccountId} already selects ${WHATSAPP_SELECTED_CHATS_MAX_COUNT} chats`,
    );

    return;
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
};
