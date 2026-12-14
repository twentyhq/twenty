import { isNonEmptyString } from '@sniptt/guards';

import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const sendLinkedinMessageToProfileOrThrow = async ({
  unipileAccountId,
  providerId,
  text,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  providerId: string;
  text: string;
  deadlineAtMs: number;
}): Promise<{ chatId: string; messageId: string }> => {
  const chatId = await findUnipileUserChatId({
    accountId: unipileAccountId,
    userId: providerId,
    deadlineAtMs,
  });

  if (!isNonEmptyString(chatId)) {
    throw new Error(
      'No existing LinkedIn conversation with this profile. Start the conversation on LinkedIn first.',
    );
  }

  const messageId = await sendUnipileChatMessage({
    accountId: unipileAccountId,
    chatId,
    text,
    attachments: [],
  });

  return { chatId, messageId };
};
