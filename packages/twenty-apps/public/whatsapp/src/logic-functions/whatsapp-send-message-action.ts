import { isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  type InputJsonSchema,
  jsonSchemaToInputSchema,
  type LogicFunctionExecutionContext,
} from 'twenty-sdk/logic-function';

import { WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/whatsapp-send-message-timeout-seconds.constant';
import { WHATSAPP_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findWhatsappActionSender } from 'src/logic-functions/utils/find-whatsapp-action-sender.util';
import { getWhatsappPhoneHandleFromNumber } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { sendWhatsappMessageToPhone } from 'src/logic-functions/utils/send-whatsapp-message-to-phone.util';

type WhatsappSendMessageActionInput = {
  sender?: unknown;
  recipientPhoneNumber?: unknown;
  messageText?: unknown;
};

type WhatsappSendMessageActionResult = {
  success: boolean;
  chatId?: string;
  messageId?: string;
  error?: string;
};

const whatsappSendMessageActionInputSchema: InputJsonSchema = {
  type: 'object',
  properties: {
    sender: {
      type: 'string',
      label: 'Sender',
      description:
        'The connected WhatsApp account to send from, by its name or phone number. Optional when only one account is available. A workflow can send from a workspace-wide account, or from the personal account of the member who runs it manually.',
    },
    recipientPhoneNumber: {
      type: 'string',
      label: 'Recipient phone number',
      description:
        'The phone number of the recipient in international format, e.g. +33612345678, typically the phone of a person.',
    },
    messageText: {
      type: 'string',
      label: 'Message',
      multiline: true,
      description: 'The plain text message to send.',
    },
  },
  required: ['recipientPhoneNumber', 'messageText'],
  additionalProperties: false,
};

const toErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const whatsappSendMessageActionHandler = async (
  { sender, recipientPhoneNumber, messageText }: WhatsappSendMessageActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<WhatsappSendMessageActionResult> => {
  if (!isString(messageText) || !isNonEmptyString(messageText.trim())) {
    return { success: false, error: 'messageText is required.' };
  }

  const recipientPhoneHandle =
    getWhatsappPhoneHandleFromNumber(recipientPhoneNumber);

  if (!isNonEmptyString(recipientPhoneHandle)) {
    return {
      success: false,
      error: `"${String(recipientPhoneNumber ?? '')}" is not a phone number.`,
    };
  }

  try {
    const actionSender = await findWhatsappActionSender({ sender, context });

    if ('error' in actionSender) {
      return { success: false, error: actionSender.error };
    }

    const { chatId, messageId } = await sendWhatsappMessageToPhone({
      ...actionSender,
      phoneHandle: recipientPhoneHandle,
      text: messageText,
    });

    return { success: true, chatId, messageId };
  } catch (error) {
    return { success: false, error: toErrorMessage(error) };
  }
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_SEND_MESSAGE_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-send-message-action',
  description:
    'Sends a WhatsApp message to a phone number from a connected WhatsApp account.',
  timeoutSeconds: WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS,
  workflowActionTriggerSettings: {
    label: 'Send WhatsApp Message',
    icon: 'IconBrandWhatsapp',
    inputSchema: jsonSchemaToInputSchema(whatsappSendMessageActionInputSchema),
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
  handler: whatsappSendMessageActionHandler,
});
