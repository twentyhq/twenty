import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/linkedin-send-message-timeout-seconds.constant';
import { LINKEDIN_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findLinkedinActionSender } from 'src/logic-functions/utils/find-linkedin-action-sender.util';
import { getLinkedinActionRecipientIdentifier } from 'src/logic-functions/utils/get-linkedin-action-recipient-identifier.util';
import { sendLinkedinMessageToProfile } from 'src/logic-functions/utils/send-linkedin-message-to-profile.util';

type LinkedinSendMessageActionInput = {
  sender?: unknown;
  recipientProfileUrl?: unknown;
  messageText?: unknown;
  sendAsInmail?: unknown;
};

type LinkedinSendMessageActionResult = {
  success: boolean;
  chatId?: string;
  messageId?: string;
  error?: string;
};

const linkedinSendMessageActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    sender: {
      type: 'string',
      label: 'Sender',
      description:
        'The connected LinkedIn account to send from, by its name or handle. Optional when only one account is available. A workflow can send from a workspace-wide account, or from the personal account of the member who runs it manually.',
    },
    recipientProfileUrl: {
      type: 'string',
      label: 'Recipient LinkedIn profile',
      description:
        'The LinkedIn profile URL of the recipient, e.g. https://www.linkedin.com/in/jane-doe, typically the LinkedIn field of a person.',
    },
    messageText: {
      type: 'string',
      label: 'Message',
      multiline: true,
      description: 'The plain text message to send.',
    },
    sendAsInmail: {
      type: 'boolean',
      label: 'Send as InMail',
      description:
        'Optional. Starts the conversation with an InMail, to reach someone who is not a connection. Needs InMail credits, except for open profiles. Ignored when a conversation already exists.',
    },
  },
  required: ['recipientProfileUrl', 'messageText'],
  additionalProperties: false,
};

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const linkedinSendMessageActionHandler = async (
  {
    sender,
    recipientProfileUrl,
    messageText,
    sendAsInmail,
  }: LinkedinSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<LinkedinSendMessageActionResult> => {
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
    const actionSender = await findLinkedinActionSender({ sender, context });

    if ('error' in actionSender) {
      return { success: false, error: actionSender.error };
    }

    const { chatId, messageId } = await sendLinkedinMessageToProfile({
      ...actionSender,
      profileIdentifier: recipientProfileIdentifier,
      text: messageText,
      isInmail: sendAsInmail === true,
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
    'Sends a LinkedIn message to a profile from a connected LinkedIn account.',
  timeoutSeconds: LINKEDIN_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Send LinkedIn Message',
    icon: 'IconBrandLinkedin',
    inputSchema: jsonSchemaToInputSchema(linkedinSendMessageActionInputSchema),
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
