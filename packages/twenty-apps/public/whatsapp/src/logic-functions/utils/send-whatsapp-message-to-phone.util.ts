import { isNonEmptyString } from '@sniptt/guards';

import { assertWhatsappChatCanBeSelectedOrThrow } from 'src/logic-functions/utils/assert-whatsapp-chat-can-be-selected-or-throw.util';
import { toWhatsappPhoneJid } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { selectWhatsappChat } from 'src/logic-functions/utils/select-whatsapp-chat.util';
import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

const sendFirstWhatsappMessage = async ({
  unipileAccountId,
  existingChatId,
  userId,
  text,
}: {
  unipileAccountId: string;
  existingChatId: string | null;
  userId: string;
  text: string;
}): Promise<{ chatId: string; messageId: string }> => {
  // Unipile only starts chats that do not exist yet
  if (!isNonEmptyString(existingChatId)) {
    return startUnipileChat({ accountId: unipileAccountId, userId, text });
  }

  const messageId = await sendUnipileChatMessage({
    accountId: unipileAccountId,
    chatId: existingChatId,
    text,
    attachments: [],
  });

  return { chatId: existingChatId, messageId };
};

export const sendWhatsappMessageToPhone = async ({
  connectedAccountId,
  unipileAccountId,
  phoneHandle,
  chatName,
  text,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  phoneHandle: string;
  chatName?: string | null;
  text: string;
}): Promise<{ chatId: string; messageId: string }> => {
  const userId = toWhatsappPhoneJid(phoneHandle);

  const existingChatId = await findUnipileUserChatId({
    accountId: unipileAccountId,
    userId,
  });

  // Checked before sending: a chat that cannot be selected would drop its replies
  await assertWhatsappChatCanBeSelectedOrThrow({
    connectedAccountId,
    existingChatId,
  });

  const { chatId, messageId } = await sendFirstWhatsappMessage({
    unipileAccountId,
    existingChatId,
    userId,
    text,
  });

  await selectWhatsappChat({
    connectedAccountId,
    chat: { id: chatId, name: chatName ?? phoneHandle },
  });

  return { chatId, messageId };
};
