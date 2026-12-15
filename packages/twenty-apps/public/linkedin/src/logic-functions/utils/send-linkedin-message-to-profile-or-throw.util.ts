import { isNonEmptyString } from '@sniptt/guards';
import { type SendAppMessageAttachment } from 'twenty-sdk/logic-function';

import { downloadLinkedinSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-linkedin-send-attachments-or-throw.util';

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

  const unipileAttachments = await downloadLinkedinSendAttachmentsOrThrow({
    attachments,
    deadlineAtMs,
  });

  const messageId = await sendUnipileChatMessage({
    accountId: unipileAccountId,
    chatId,
    text,
    attachments: unipileAttachments,
  });

  return { chatId, messageId };
};
