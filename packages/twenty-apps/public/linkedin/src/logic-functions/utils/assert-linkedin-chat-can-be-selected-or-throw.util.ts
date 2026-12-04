import { LINKEDIN_SELECTED_CHATS_MAX_COUNT } from 'src/constants/linkedin-selected-chats-max-count.constant';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { isLinkedinChatSelected } from 'src/logic-functions/utils/is-linkedin-chat-selected.util';

export const assertLinkedinChatCanBeSelectedOrThrow = async ({
  connectedAccountId,
  existingChatId,
}: {
  connectedAccountId: string;
  existingChatId: string | null;
}): Promise<void> => {
  const settings = await getLinkedinSettings(connectedAccountId);

  if (
    isLinkedinChatSelected({ settings, chatId: existingChatId ?? '' }) ||
    settings.selectedChats.length < LINKEDIN_SELECTED_CHATS_MAX_COUNT
  ) {
    return;
  }

  throw new Error(
    `LinkedIn only imports your ${LINKEDIN_SELECTED_CHATS_MAX_COUNT} selected conversations: unselect one in the LinkedIn settings to start a new one`,
  );
};
