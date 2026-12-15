import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type SendAppMessagePayload,
  type SendAppMessageResult,
} from 'twenty-sdk/logic-function';

import { INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/instagram-attachment-deadline-margin-milliseconds.constant';
import { INSTAGRAM_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/instagram-send-message-timeout-seconds.constant';
import { INSTAGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadInstagramSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-instagram-send-attachments-or-throw.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const instagramSendMessageHandler = async ({
  connectedAccountId,
  threadExternalId,
  text,
  attachments,
}: SendAppMessagePayload): Promise<SendAppMessageResult> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Instagram connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    Date.now() +
    INSTAGRAM_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const unipileAttachments = await downloadInstagramSendAttachmentsOrThrow({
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
  universalIdentifier: INSTAGRAM_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'instagram-send-message',
  description:
    'Sends a reply written in Twenty, with its attachments, to its Instagram conversation through Unipile.',
  timeoutSeconds: INSTAGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
  handler: instagramSendMessageHandler,
});
