import { kv } from 'twenty-sdk/logic-function';

import { LINKEDIN_SELECTED_CHAT_NAME_MAX_LENGTH } from 'src/constants/linkedin-selected-chat-name-max-length.constant';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { isLinkedinChatSelected } from 'src/logic-functions/utils/is-linkedin-chat-selected.util';
import { type LinkedinSelectedChat } from 'src/types/linkedin-selected-chat.type';

const SELECT_LINKEDIN_CHAT_MAX_WRITES = 3;

const writeSelectedChatUntilKept = async ({
  connectedAccountId,
  chat,
}: {
  connectedAccountId: string;
  chat: LinkedinSelectedChat;
}): Promise<boolean> => {
  for (let writeCount = 0; ; writeCount++) {
    const settings = await getLinkedinSettings(connectedAccountId);

    if (isLinkedinChatSelected({ settings, chatId: chat.id })) {
      return true;
    }

    if (writeCount === SELECT_LINKEDIN_CHAT_MAX_WRITES) {
      return false;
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
  }
};

// Settings are one KV value with no atomic update: re-reading after each write
// restores a chat a concurrent write dropped. Never throws, the message is already sent.
export const selectLinkedinChat = async (args: {
  connectedAccountId: string;
  chat: LinkedinSelectedChat;
}): Promise<void> => {
  try {
    if (!(await writeSelectedChatUntilKept(args))) {
      console.error(
        `[linkedin] chat ${args.chat.id} kept being overwritten, its replies may be skipped`,
      );
    }
  } catch (error) {
    console.error(
      `[linkedin] chat ${args.chat.id} not selected, its replies may be skipped: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
