import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type SendAppMessagePayload,
  type SendAppMessageResult,
} from 'twenty-sdk/logic-function';

import { MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/messenger-attachments.constant';
import { MESSENGER_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/messenger-messaging.constant';
import { MESSENGER_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadMessengerSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-messenger-send-attachments-or-throw.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const messengerSendMessageHandler = async ({
  connectedAccountId,
  threadExternalId,
  text,
  attachments,
}: SendAppMessagePayload): Promise<SendAppMessageResult> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `Messenger connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs =
    Date.now() +
    MESSENGER_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const unipileAttachments = await downloadMessengerSendAttachmentsOrThrow({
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
  universalIdentifier: MESSENGER_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'messenger-send-message',
  description:
    'Sends a reply written in Twenty, with its attachments, to its Messenger conversation through Unipile.',
  timeoutSeconds: MESSENGER_SEND_MESSAGE_TIMEOUT_SECONDS,
  handler: messengerSendMessageHandler,
});
