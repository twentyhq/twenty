import { WHATSAPP_SELECTED_CHATS_MAX_COUNT } from 'src/constants/whatsapp-selected-chats-max-count.constant';
import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { isWhatsappChatSelected } from 'src/logic-functions/utils/is-whatsapp-chat-selected.util';

export const assertWhatsappChatCanBeSelectedOrThrow = async ({
  connectedAccountId,
  existingChatId,
}: {
  connectedAccountId: string;
  existingChatId: string | null;
}): Promise<void> => {
  const settings = await getWhatsappSettings(connectedAccountId);

  if (
    isWhatsappChatSelected({ settings, chatId: existingChatId ?? '' }) ||
    settings.selectedChats.length < WHATSAPP_SELECTED_CHATS_MAX_COUNT
  ) {
    return;
  }

  throw new Error(
    `WhatsApp only imports your ${WHATSAPP_SELECTED_CHATS_MAX_COUNT} selected conversations: unselect one in the WhatsApp settings to start a new one`,
  );
};
