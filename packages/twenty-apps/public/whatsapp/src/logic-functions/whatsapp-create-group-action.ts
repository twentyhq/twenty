import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/whatsapp-attachment-deadline-margin-milliseconds.constant';
import { WHATSAPP_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/whatsapp-connected-account-input-schema-property.constant';
import { WHATSAPP_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY } from 'src/constants/whatsapp-sender-account-tool-input-schema-property.constant';
import { WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS } from 'src/constants/whatsapp-send-message-timeout-seconds.constant';
import { WHATSAPP_CREATE_GROUP_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findWhatsappActionSenderOrThrow } from 'src/logic-functions/utils/find-whatsapp-action-sender-or-throw.util';
import { getWhatsappUserIdFromPhoneOrThrow } from 'src/logic-functions/utils/get-whatsapp-user-id-from-phone-or-throw.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

type WhatsappCreateGroupActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  groupName?: unknown;
  memberPhoneNumbers?: unknown;
  messageText?: unknown;
};

// A workflow variable often holds several numbers in one string
const splitPhoneNumbers = (phoneNumbers: unknown): unknown[] =>
  (Array.isArray(phoneNumbers) ? phoneNumbers : [phoneNumbers])
    .flatMap((phoneNumber) =>
      isString(phoneNumber)
        ? phoneNumber.split(/[,;\n]/).map((part) => part.trim())
        : [phoneNumber],
    )
    .filter(
      (phoneNumber) =>
        isDefined(phoneNumber) &&
        (!isString(phoneNumber) || isNonEmptyString(phoneNumber)),
    );

export const whatsappCreateGroupActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    groupName,
    memberPhoneNumbers,
    messageText,
  }: WhatsappCreateGroupActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string; messageId: string | null }> => {
  const deadlineAtMs =
    Date.now() +
    WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    WHATSAPP_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  if (!isString(groupName) || !isNonEmptyString(groupName.trim())) {
    throw new Error('groupName is required.');
  }

  if (isDefined(messageText) && !isString(messageText)) {
    throw new Error('messageText must be text.');
  }

  const memberUserIds = [
    ...new Set(
      splitPhoneNumbers(memberPhoneNumbers).map(
        getWhatsappUserIdFromPhoneOrThrow,
      ),
    ),
  ];

  if (!isNonEmptyArray(memberUserIds)) {
    throw new Error('memberPhoneNumbers needs at least one phone number.');
  }

  const { unipileAccountId } = await findWhatsappActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  return startUnipileChat({
    accountId: unipileAccountId,
    userIds: memberUserIds,
    name: groupName.trim(),
    // An empty text creates the group without a first message
    text: isString(messageText) ? messageText : '',
    deadlineAtMs,
  });
};

export default defineLogicFunction({
  universalIdentifier: WHATSAPP_CREATE_GROUP_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'whatsapp-create-group-action',
  description:
    'Creates a WhatsApp group from a connected WhatsApp account with the given phone numbers, and optionally posts a first message.',
  timeoutSeconds: WHATSAPP_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        groupName: { type: 'string' },
        memberPhoneNumbers: {
          type: 'string',
          description: 'Comma-separated phone numbers with country code.',
        },
        messageText: { type: 'string', description: 'Optional first message.' },
        senderAccount: WHATSAPP_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['groupName', 'memberPhoneNumbers'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Create Group',
    icon: 'IconBrandWhatsapp',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: WHATSAPP_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          groupName: { type: 'string', label: 'Group name' },
          memberPhoneNumbers: {
            type: 'string',
            label: 'Member phone numbers, with country code, comma-separated',
          },
          messageText: {
            type: 'string',
            label: 'First message (optional)',
            multiline: true,
          },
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
  handler: whatsappCreateGroupActionHandler,
});
