import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
import { LINKEDIN_RECIPIENT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-recipient-input-schema-property.constant';
import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_WORKFLOW_ACTION_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/linkedin-workflow-action-deadline-margin-milliseconds.constant';
import { LINKEDIN_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findLinkedinActionSender } from 'src/logic-functions/utils/find-linkedin-action-sender.util';
import { getLinkedinActionRecipientIdentifier } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier.util';
import { sendLinkedinMessageToProfileOrThrow } from 'src/logic-functions/utils/send-linkedin-message-to-profile-or-throw.util';

type LinkedinSendMessageActionInput = {
  connectedAccountId?: unknown;
  recipientProfileUrl?: unknown;
  messageText?: unknown;
};

type LinkedinSendMessageActionResult = {
  success: boolean;
  chatId?: string;
  messageId?: string;
  error?: string;
};

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const linkedinSendMessageActionHandler = async (
  {
    connectedAccountId,
    recipientProfileUrl,
    messageText,
  }: LinkedinSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinSendMessageActionResult> => {
  const deadlineAtMs =
    Date.now() +
    LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    LINKEDIN_WORKFLOW_ACTION_DEADLINE_MARGIN_MILLISECONDS;

  if (!isString(messageText) || !isNonEmptyString(messageText.trim())) {
    return { success: false, error: 'messageText is required.' };
  }

  const recipientProfileIdentifier =
    getLinkedinActionRecipientIdentifier(recipientProfileUrl);

  if (!isNonEmptyString(recipientProfileIdentifier)) {
    return {
      success: false,
      error: `"${String(recipientProfileUrl ?? '')}" is not a LinkedIn profile URL.`,
    };
  }

  try {
    const actionSender = await findLinkedinActionSender({
      connectedAccountId,
      context,
    });

    if ('error' in actionSender) {
      return { success: false, error: actionSender.error };
    }

    const { chatId, messageId } = await sendLinkedinMessageToProfileOrThrow({
      ...actionSender,
      profileIdentifier: recipientProfileIdentifier,
      text: messageText,
      deadlineAtMs,
    });

    return { success: true, chatId, messageId };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};

export default defineLogicFunction({
  universalIdentifier: LINKEDIN_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'linkedin-send-message-action',
  description:
    'Sends a LinkedIn message to an existing conversation with a profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Send LinkedIn Message',
    icon: 'IconBrandLinkedin',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          recipientProfileUrl: LINKEDIN_RECIPIENT_INPUT_SCHEMA_PROPERTY,
          messageText: { type: 'string', label: 'Message', multiline: true },
        },
      },
    ],
    outputSchema: [
      {
        type: 'object',
        properties: {
          success: { type: 'boolean' },
          chatId: { type: 'string' },
          messageId: { type: 'string' },
          error: { type: 'string' },
        },
      },
    ],
  },
  handler: linkedinSendMessageActionHandler,
});
