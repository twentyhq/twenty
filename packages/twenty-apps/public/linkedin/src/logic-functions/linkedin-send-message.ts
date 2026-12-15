import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  type SendAppMessagePayload,
  type SendAppMessageResult,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_SEND_MESSAGE_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadLinkedinSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-linkedin-send-attachments-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { sendUnipileChatMessage } from 'src/unipile/utils/send-unipile-chat-message.util';

export const linkedinSendMessageHandler = async ({
  connectedAccountId,
  threadExternalId,
  text,
  attachments,
}: SendAppMessagePayload): Promise<SendAppMessageResult> => {
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;

  if (!isNonEmptyString(unipileAccountId)) {
    throw new Error(
      `LinkedIn connection ${connectedAccountId} has no Unipile account`,
    );
  }

  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const unipileAttachments = await downloadLinkedinSendAttachmentsOrThrow({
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
  universalIdentifier: LINKEDIN_SEND_MESSAGE_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-send-message',
  description:
    'Sends a reply written in Twenty, with its attachments, to its LinkedIn conversation through Unipile.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  handler: linkedinSendMessageHandler,
});
