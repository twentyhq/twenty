import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { getLinkedinStartedChatKvKey } from 'src/logic-functions/utils/get-linkedin-started-chat-kv-key.util';
import { isLinkedinChatSelected } from 'src/logic-functions/utils/is-linkedin-chat-selected.util';
import { type LinkedinSettings } from 'src/types/linkedin-settings.type';

// A chat started from Twenty counts as selected, so its replies are kept
// without touching the member's selection (capped, and rewritten as a whole)
export const getLinkedinChatImportSettings = async ({
  connectedAccountId,
  chatId,
}: {
  connectedAccountId: string;
  chatId: string;
}): Promise<LinkedinSettings> => {
  const settings = await getLinkedinSettings(connectedAccountId);

  if (isLinkedinChatSelected({ settings, chatId })) {
    return settings;
  }

  const startedChat = await kv.get<boolean>(
    getLinkedinStartedChatKvKey({ connectedAccountId, chatId }),
  );

  if (!isDefined(startedChat)) {
    return settings;
  }

  return {
    ...settings,
    selectedChats: [...settings.selectedChats, { id: chatId, name: '' }],
  };
};
