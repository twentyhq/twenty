import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/whatsapp-attachment-deadline-margin-milliseconds.constant';
import { WHATSAPP_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/whatsapp-connected-account-input-schema-property.constant';
import { WHATSAPP_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/whatsapp-sender-account-tool-input-schema-property.constant';
import { WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/whatsapp-send-message-timeout-seconds.constant';
import { WHATSAPP_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { downloadWhatsappSendAttachmentsOrThrow } from 'src/logic-functions/utils/download-whatsapp-send-attachments-or-throw.util';
import { findWhatsappActionSenderOrThrow } from 'src/logic-functions/utils/find-whatsapp-action-sender-or-throw.util';
import { getWhatsappUserIdFromPhoneOrThrow } from 'src/logic-functions/utils/get-whatsapp-user-id-from-phone-or-throw.util';
import { parseWhatsappActionAttachmentsOrThrow } from 'src/logic-functions/utils/parse-whatsapp-action-attachments-or-throw.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

type WhatsappSendMessageActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientPhoneNumber?: unknown;
  messageText?: unknown;
  attachments?: unknown;
};

export const whatsappSendMessageActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientPhoneNumber,
    messageText,
    attachments,
  }: WhatsappSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string; messageId: string | null }> => {
  const deadlineAtMs =
    Date.now() +
    WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  const actionAttachments = parseWhatsappActionAttachmentsOrThrow(attachments);
  const text = isString(messageText) ? messageText.trim() : '';

  if (!isNonEmptyString(text) && !isNonEmptyArray(actionAttachments)) {
    throw new Error('messageText is required.');
  }

  const recipientUserId =
    getWhatsappUserIdFromPhoneOrThrow(recipientPhoneNumber);

  const { unipileAccountId } = await findWhatsappActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const unipileAttachments = await downloadWhatsappSendAttachmentsOrThrow({
    attachments: actionAttachments,
    deadlineAtMs,
  });

  // WhatsApp keeps one 1:1 chat per user, so this also sends into an existing conversation
  return startUnipileChat({
    accountId: unipileAccountId,
    userIds: recipientUserId,
    text,
    attachments: unipileAttachments,
    deadlineAtMs,
  });
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-send-message-action',
  description:
    'Sends a WhatsApp message, with optional attachments, to a phone number from a connected WhatsApp account, starting the conversation when there is none yet.',
  timeoutSeconds: WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        recipientPhoneNumber: {
          type: 'string',
          description: 'Phone number with country code, e.g. +33612345678.',
        },
        messageText: { type: 'string', description: 'Message text.' },
        senderAccount: WHATSAPP_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['recipientPhoneNumber', 'messageText'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Send Message',
    icon: 'IconBrandWhatsapp',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: WHATSAPP_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientPhoneNumber: {
            type: 'string',
            label: 'Phone number, with country code',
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
  handler: whatsappSendMessageActionHandler,
});
