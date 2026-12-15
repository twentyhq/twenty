import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type SendAppMessagePayload,
  type SendAppMessageResult,
} from 'twenty-sdk/logic-function';

import { TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/telegram-attachment-deadline-margin-milliseconds.constant';
import { TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/telegram-send-message-timeout-seconds.constant';
import { TELEGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadTelegramSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-telegram-send-attachments-or-throw.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const telegramSendMessageHandler = async ({
  connectedAccountId,
  threadExternalId,
  text,
  attachments,
}: SendAppMessagePayload): Promise<SendAppMessageResult> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Telegram connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    Date.now() +
    TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const unipileAttachments = await downloadTelegramSendAttachmentsOrThrow({
    attachments,
    deadlineAtMs,
  });

  const externalId = await sendUnipileChatMessage({
    accountId: unipileAccountId,
    chatId: threadExternalId,
    text,
    attachments: unipileAttachments,
  });

  return { externalId };
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'telegram-send-message',
  description:
    'Sends a reply written in Twenty, with its attachments, to its Telegram conversation through Unipile.',
  timeoutSeconds: TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
  handler: telegramSendMessageHandler,
});
