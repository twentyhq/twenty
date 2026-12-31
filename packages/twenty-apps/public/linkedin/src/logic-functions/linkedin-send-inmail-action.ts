import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_PROFILE_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-profile-tool-input-schema-property.constant';
import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-sender-account-tool-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import {
  LINKEDIN_SEND_INMAIL_ACTION_UNIVERSAL_IDENTIFIER,
  USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { findLinkedinActionSenderOrThrow } from 'src/logic-functions/utils/find-linkedin-action-sender-or-throw.util';
import { getLinkedinActionRecipientOrThrow } from 'src/logic-functions/utils/get-linkedin-action-recipient-or-throw.util';
import { getLinkedinSendDeadlineAtMs } from 'src/logic-functions/utils/get-linkedin-send-deadline-at-ms.util';
import { sendUnipileInmail } from 'src/unipile/utils/send-unipile-inmail.util';

type LinkedinSendInmailActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  recipientProfileUrl?: unknown;
  messageText?: unknown;
};

export const linkedinSendInmailActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    recipientProfileUrl,
    messageText,
  }: LinkedinSendInmailActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string }> => {
  const text = isString(messageText) ? messageText.trim() : '';

  if (!isNonEmptyString(text)) {
    throw new Error('messageText is required.');
  }

  const deadlineAtMs = getLinkedinSendDeadlineAtMs();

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

  const chatId = await sendUnipileInmail({
    accountId: unipileAccountId,
    userId: providerId,
    text,
  });

  return { chatId };
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_SEND_INMAIL_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-send-inmail-action',
  requiredPermissionFlagUniversalIdentifiers: [
    USE_LINKEDIN_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER,
  ],
  description:
    'Sends a LinkedIn InMail to a profile outside the network of a connected LinkedIn account, using its InMail credits.',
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
    label: 'Send InMail',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: {
            type: 'string',
            label: 'Recipient (eg: john-ternus)',
          },
          messageText: { type: 'string', label: 'Message', multiline: true },
        },
      },
    ],
    outputSchema: [
      { type: 'object', properties: { chatId: { type: 'string' } } },
    ],
  },
  handler: linkedinSendInmailActionHandler,
});
