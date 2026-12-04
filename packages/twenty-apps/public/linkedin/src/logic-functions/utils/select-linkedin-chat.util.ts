import { kv } from 'twenty-sdk/logic-function';

import { LINKEDIN_SELECTED_CHAT_NAME_MAX_LENGTH } from 'src/constants/linkedin-selected-chat-name-max-length.constant';
import { getLinkedinConnectionKvKey } from 'src/logic-functions/utils/get-linkedin-connection-kv-key.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { isLinkedinChatSelected } from 'src/logic-functions/utils/is-linkedin-chat-selected.util';
import { type LinkedinSelectedChat } from 'src/types/linkedin-selected-chat.type';

const SELECT_LINKEDIN_CHAT_MAX_WRITES = 3;

type SelectLinkedinChatOutcome = 'ADDED' | 'ALREADY_SELECTED' | 'OVERWRITTEN';

const writeSelectedChatUntilKept = async ({
  connectedAccountId,
  chat,
}: {
  connectedAccountId: string;
  chat: LinkedinSelectedChat;
}): Promise<SelectLinkedinChatOutcome> => {
  for (let writeCount = 0; ; writeCount++) {
    const settings = await getLinkedinSettings(connectedAccountId);

    if (isLinkedinChatSelected({ settings, chatId: chat.id })) {
      return writeCount === 0 ? 'ALREADY_SELECTED' : 'ADDED';
    }

    if (writeCount === SELECT_LINKEDIN_CHAT_MAX_WRITES) {
      return 'OVERWRITTEN';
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

// No atomic KV update, so re-read after each write; never throws as the message is sent.
// Resolves to whether the chat was added to the selection.
export const selectLinkedinChat = async (args: {
  connectedAccountId: string;
  chat: LinkedinSelectedChat;
}): Promise<boolean> => {
  try {
    const outcome = await writeSelectedChatUntilKept(args);

    if (outcome === 'OVERWRITTEN') {
      console.error(
        `[linkedin] chat ${args.chat.id} kept being overwritten, its replies may be skipped`,
      );
    }

    return outcome === 'ADDED';
  } catch (error) {
    console.error(
      `[linkedin] chat ${args.chat.id} not selected, its replies may be skipped: ${error instanceof Error ? error.message : String(error)}`,
    );

    return false;
  }
};
