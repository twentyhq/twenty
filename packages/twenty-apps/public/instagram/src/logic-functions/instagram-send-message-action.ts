import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/instagram-attachments.constant';
import {
  INSTAGRAM_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
  INSTAGRAM_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
  INSTAGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
} from 'src/constants/instagram-messaging.constant';
import { INSTAGRAM_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadInstagramSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-instagram-send-attachments-or-throw.util';
import { findInstagramActionSenderOrThrow } from 'src/logic-functions/utils/find-instagram-action-sender-or-throw.util';
import { getInstagramUserIdOrThrow } from 'src/logic-functions/utils/get-instagram-user-id-or-throw.util';
import { parseInstagramActionAttachmentsOrThrow } from 'src/logic-functions/utils/parse-instagram-action-attachments-or-throw.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

type InstagramSendMessageActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientUsername?: unknown;
  messageText?: unknown;
  attachments?: unknown;
};

export const instagramSendMessageActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientUsername,
    messageText,
    attachments,
  }: InstagramSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string; messageId: string | null }> => {
  const deadlineAtMs =
    Date.now() +
    INSTAGRAM_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const actionAttachments = parseInstagramActionAttachmentsOrThrow(attachments);
  const text = isString(messageText) ? messageText.trim() : '';

  if (!isNonEmptyString(text) && !isNonEmptyArray(actionAttachments)) {
    throw new Error('messageText is required.');
  }

  const { unipileAccountId } = await findInstagramActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const recipientUserId = await getInstagramUserIdOrThrow({
    accountId: unipileAccountId,
    recipient: recipientUsername,
    deadlineAtMs,
  });

  const unipileAttachments = await downloadInstagramSendAttachmentsOrThrow({
    attachments: actionAttachments,
    deadlineAtMs,
  });

  // Instagram keeps one 1:1 chat per user, so this also sends into an existing conversation
  return startUnipileChat({
    accountId: unipileAccountId,
    userIds: recipientUserId,
    text,
    attachments: unipileAttachments,
    deadlineAtMs,
  });
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'instagram-send-message-action',
  description:
    'Sends an Instagram direct message, with optional attachments, to a username from a connected Instagram account, starting the conversation when there is none yet.',
  timeoutSeconds: INSTAGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        recipientUsername: {
          type: 'string',
          description:
            'Instagram username or profile link of the recipient, e.g. @twentycrm.',
        },
        messageText: { type: 'string', description: 'Message text.' },
        senderAccount: INSTAGRAM_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['recipientUsername', 'messageText'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Send Message',
    icon: 'IconBrandInstagram',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: INSTAGRAM_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientUsername: {
            type: 'string',
            label: 'Instagram username',
          },
          messageText: { type: 'string', label: 'Message', multiline: true },
          attachments: { type: 'files', label: 'Attachments' },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          chatId: { type: 'string' },
          messageId: { type: 'string' },
        },
      },
    ],
  },
  handler: instagramSendMessageActionHandler,
});
