import { kv } from 'twenty-sdk/logic-function';

import { LINKEDIN_SELECTED_CHAT_NAME_MAX_LENGTH } from 'src/constants/linkedin-selected-chat-name-max-length.constant';
import { LINKEDIN_SELECTED_CHATS_MAX_COUNT } from 'src/constants/linkedin-selected-chats-max-count.constant';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { isLinkedinChatSelected } from 'src/logic-functions/utils/is-linkedin-chat-selected.util';
import { type LinkedinSelectedChat } from 'src/types/linkedin-selected-chat.type';

export const selectLinkedinChat = async ({
  connectedAccountId,
  chat,
}: {
  connectedAccountId: string;
  chat: LinkedinSelectedChat;
}): Promise<void> => {
  const settings = await getLinkedinSettings(connectedAccountId);

  if (isLinkedinChatSelected({ settings, chatId: chat.id })) {
    return;
  }

  if (settings.selectedChats.length >= LINKEDIN_SELECTED_CHATS_MAX_COUNT) {
    console.warn(
      `[linkedin] chat ${chat.id} not selected: ${connectedAccountId} already selects ${LINKEDIN_SELECTED_CHATS_MAX_COUNT} chats`,
    );

    return;
  }

  await kv.set(
    getLinkedinConnectionKvKey({ kind: 'settings', connectedAccountId }),
    {
      ...settings,
      selectedChats: [
        ...settings.selectedChats,
        {
          id: chat.id,
          name: chat.name.slice(0, LINKEDIN_SELECTED_CHAT_NAME_MAX_LENGTH),
        },
      ],
    },
  );
};
