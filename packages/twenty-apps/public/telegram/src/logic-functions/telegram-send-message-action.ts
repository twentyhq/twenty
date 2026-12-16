import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/telegram-attachments';
import {
  TELEGRAM_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
  TELEGRAM_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
  TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
} from 'src/constants/telegram-sync';
import { TELEGRAM_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadTelegramSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-telegram-send-attachments-or-throw.util';
import { findTelegramActionSenderOrThrow } from 'src/logic-functions/utils/find-telegram-action-sender-or-throw.util';
import { parseTelegramActionAttachmentsOrThrow } from 'src/logic-functions/utils/parse-telegram-action-attachments-or-throw.util';
import { parseTelegramHandleOrThrow } from 'src/logic-functions/utils/parse-telegram-handle-or-throw.util';
import { resolveTelegramUserId } from 'src/logic-functions/utils/resolve-telegram-user-id.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

type TelegramSendMessageActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipient?: unknown;
  messageText?: unknown;
  attachments?: unknown;
};

export const telegramSendMessageActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipient,
    messageText,
    attachments,
  }: TelegramSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string; messageId: string | null }> => {
  const deadlineAtMs =
    Date.now() +
    TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const actionAttachments = parseTelegramActionAttachmentsOrThrow(attachments);
  const text = isString(messageText) ? messageText.trim() : '';

  if (!isNonEmptyString(text) && !isNonEmptyArray(actionAttachments)) {
    throw new Error('messageText is required.');
  }

  const recipientHandle = parseTelegramHandleOrThrow(recipient);

  const { unipileAccountId } = await findTelegramActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const recipientUserId = await resolveTelegramUserId({
    unipileAccountId,
    handle: recipientHandle,
    deadlineAtMs,
  });

  const unipileAttachments = await downloadTelegramSendAttachmentsOrThrow({
    attachments: actionAttachments,
    deadlineAtMs,
  });

  // Telegram keeps one 1:1 chat per user, so this also sends into an existing conversation
  return startUnipileChat({
    accountId: unipileAccountId,
    userIds: recipientUserId,
    text,
    attachments: unipileAttachments,
    deadlineAtMs,
  });
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'telegram-send-message-action',
  description:
    'Sends a Telegram message, with optional attachments, to a Telegram username or user id from a connected Telegram account, starting the conversation when there is none yet.',
  timeoutSeconds: TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        recipient: {
          type: 'string',
          description: 'Telegram username, e.g. @jane_doe, or numeric user id.',
        },
        messageText: { type: 'string', description: 'Message text.' },
        senderAccount: TELEGRAM_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['recipient', 'messageText'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Send Message',
    icon: 'IconBrandTelegram',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: TELEGRAM_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipient: {
            type: 'string',
            label: 'Username or user id',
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
  handler: telegramSendMessageActionHandler,
});
