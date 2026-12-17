import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/messenger-attachments.constant';
import {
  MESSENGER_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
  MESSENGER_SEND_MESSAGE_TIMEOUT_SECONDS,
  MESSENGER_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
} from 'src/constants/messenger-messaging.constant';
import { MESSENGER_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadMessengerSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-messenger-send-attachments-or-throw.util';
import { findMessengerActionSenderOrThrow } from 'src/logic-functions/utils/find-messenger-action-sender-or-throw.util';
import { getMessengerUserIdOrThrow } from 'src/logic-functions/utils/get-messenger-user-id-or-throw.util';
import { parseMessengerActionAttachmentsOrThrow } from 'src/logic-functions/utils/parse-messenger-action-attachments-or-throw.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

type MessengerSendMessageActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientUsername?: unknown;
  messageText?: unknown;
  attachments?: unknown;
};

export const messengerSendMessageActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientUsername,
    messageText,
    attachments,
  }: MessengerSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string; messageId: string | null }> => {
  const deadlineAtMs =
    Date.now() +
    MESSENGER_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const actionAttachments = parseMessengerActionAttachmentsOrThrow(attachments);
  const text = isString(messageText) ? messageText.trim() : '';

  if (!isNonEmptyString(text) && !isNonEmptyArray(actionAttachments)) {
    throw new Error('messageText is required.');
  }

  const { unipileAccountId } = await findMessengerActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const recipientUserId = await getMessengerUserIdOrThrow({
    accountId: unipileAccountId,
    recipient: recipientUsername,
    deadlineAtMs,
  });

  const unipileAttachments = await downloadMessengerSendAttachmentsOrThrow({
    attachments: actionAttachments,
    deadlineAtMs,
  });

  // Messenger keeps one 1:1 chat per user, so this also sends into an existing conversation
  return startUnipileChat({
    accountId: unipileAccountId,
    userId: recipientUserId,
    text,
    attachments: unipileAttachments,
    deadlineAtMs,
  });
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'messenger-send-message-action',
  description:
    'Sends a Messenger message, with optional attachments, to a username from a connected Messenger account, starting the conversation when there is none yet.',
  timeoutSeconds: MESSENGER_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        recipientUsername: {
          type: 'string',
          description:
            'Facebook username or profile link of the recipient, e.g. @twentycrm or facebook.com/twentycrm.',
        },
        messageText: { type: 'string', description: 'Message text.' },
        senderAccount: MESSENGER_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['recipientUsername', 'messageText'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Send Message',
    icon: 'IconBrandMessenger',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: MESSENGER_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientUsername: {
            type: 'string',
            label: 'Facebook username',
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
  handler: messengerSendMessageActionHandler,
});
