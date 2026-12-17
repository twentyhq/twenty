import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type SendAppMessagePayload,
  type SendAppMessageResult,
} from 'twenty-sdk/logic-function';

import { WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/whatsapp-attachment-deadline-margin-milliseconds.constant';
import { WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/whatsapp-send-message-timeout-seconds.constant';
import { WHATSAPP_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadWhatsappSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-whatsapp-send-attachments-or-throw.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const whatsappSendMessageHandler = async ({
  connectedAccountId,
  threadExternalId,
  text,
  attachments,
}: SendAppMessagePayload): Promise<SendAppMessageResult> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `WhatsApp connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    Date.now() +
    WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const unipileAttachments = await downloadWhatsappSendAttachmentsOrThrow({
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
  universalIdentifier: WHATSAPP_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-send-message',
  description:
    'Sends a reply written in Twenty, with its attachments, to its WhatsApp conversation through Unipile.',
  timeoutSeconds: WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS,
  handler: whatsappSendMessageHandler,
});
