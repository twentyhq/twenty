import { kv } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { getWhatsappStartedChatKvKey } from 'src/logic-functions/utils/get-whatsapp-started-chat-kv-key.util';
import { isWhatsappChatSelected } from 'src/logic-functions/utils/is-whatsapp-chat-selected.util';
import { type WhatsappSettings } from 'src/types/whatsapp-settings.type';

// A chat started from Twenty counts as selected, so its replies are kept
// without touching the member's selection (capped, and rewritten as a whole)
export const getWhatsappChatImportSettings = async ({
  connectedAccountId,
  chatId,
}: {
  connectedAccountId: string;
  chatId: string;
}): Promise<WhatsappSettings> => {
  const settings = await getWhatsappSettings(connectedAccountId);

  if (isWhatsappChatSelected({ settings, chatId })) {
    return settings;
  }

  const startedChat = await kv.get<boolean>(
    getWhatsappStartedChatKvKey({ connectedAccountId, chatId }),
  );

  if (!isDefined(startedChat)) {
    return settings;
  }

  return {
    ...settings,
    selectedChats: [...settings.selectedChats, { id: chatId, name: '' }],
  };
};
