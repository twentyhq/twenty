import { isNonEmptyString } from '@sniptt/guards';
import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';

import { downloadSendMessageAttachmentsOrThrow } from 'src/logic-functions/utils/download-send-message-attachments-or-throw.util';
import { findUnipileUserChatId } from 'src/unipile/utils/find-unipile-user-chat-id.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const sendLinkedinMessageToProfileOrThrow = async ({
  unipileAccountId,
  providerId,
  text,
  attachments,
  deadlineAtMs,
}: {
  unipileAccountId: string;
  providerId: string;
  text: string;
  attachments: SendAppMessageAttachment[];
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
    attachments: await downloadSendMessageAttachmentsOrThrow({
      attachments,
      deadlineAtMs,
    }),
  });

  return { chatId, messageId };
};
