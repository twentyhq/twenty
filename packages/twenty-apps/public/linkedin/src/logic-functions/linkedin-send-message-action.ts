import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_RECIPIENT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-recipient-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { parseLinkedinActionAttachmentsOrThrow } from 'src/logic-functions/utils/parse-linkedin-action-attachments-or-throw.util';
import { sendLinkedinMessageToProfileOrThrow } from 'src/logic-functions/utils/send-linkedin-message-to-profile-or-throw.util';

type LinkedinSendMessageActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientProfileUrl?: unknown;
  messageText?: unknown;
  attachments?: unknown;
};

export const linkedinSendMessageActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientProfileUrl,
    messageText,
    attachments,
  }: LinkedinSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string; messageId: string }> => {
  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

  const actionAttachments = parseLinkedinActionAttachmentsOrThrow(attachments);
  const text = isString(messageText) ? messageText.trim() : '';

  if (!isNonEmptyString(text) && !isNonEmptyArray(actionAttachments)) {
    throw new Error('messageText is required.');
  }

  const { unipileAccountId } = await findLinkedinActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const { providerId } = await getLinkedinActionRecipientOrThrow({
    recipientProfileUrl,
    unipileAccountId,
    deadlineAtMs,
  });

  return sendLinkedinMessageToProfileOrThrow({
    unipileAccountId,
    providerId,
    text,
    attachments: actionAttachments,
    deadlineAtMs,
  });
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-send-message-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Sends a LinkedIn message, with optional attachments, to an existing conversation with a profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        recipientProfileUrl: LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY,
        messageText: { type: 'string', description: 'Message text.' },
        senderAccount: LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['recipientProfileUrl', 'messageText'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Send Message',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: LINKEDIN_RECIPIENT_INPUT_SCHEMA_PROPERTY,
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
  handler: linkedinSendMessageActionHandler,
});
