import { isNonEmptyArray, isNonEmptyString, isString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import { type LogicFunctionExecutionContext } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/telegram-attachments';
import {
  TELEGRAM_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
  TELEGRAM_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
  TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
} from 'src/constants/telegram-sync';
import { TELEGRAM_CREATE_GROUP_ACTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { findTelegramActionSenderOrThrow } from 'src/logic-functions/utils/find-telegram-action-sender-or-throw.util';
import { parseTelegramHandleOrThrow } from 'src/logic-functions/utils/parse-telegram-handle-or-throw.util';
import { resolveTelegramUserId } from 'src/logic-functions/utils/resolve-telegram-user-id.util';
import { startUnipileChat } from 'src/unipile/utils/start-unipile-chat.util';

type TelegramCreateGroupActionInput = {
  connectedAccountId?: unknown;
  senderAccount?: unknown;
  groupName?: unknown;
  members?: unknown;
  messageText?: unknown;
};

// A workflow variable often holds several members in one string
const splitMembers = (values: unknown): unknown[] =>
  (Array.isArray(values) ? values : [values])
    .flatMap((value) =>
      isString(value)
        ? value.split(/[,;\n]/).map((part) => part.trim())
        : [value],
    )
    .filter(
      (value) =>
        isDefined(value) && (!isString(value) || isNonEmptyString(value)),
    );

export const telegramCreateGroupActionHandler = async (
  {
    connectedAccountId,
    senderAccount,
    groupName,
    members,
    messageText,
  }: TelegramCreateGroupActionInput,
  context: Pick<LogicFunctionExecutionContext, 'userWorkspaceId'>,
): Promise<{ chatId: string; messageId: string | null }> => {
  const deadlineAtMs =
    Date.now() +
    TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS * 1000 -
    TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS;

  if (!isString(groupName) || !isNonEmptyString(groupName.trim())) {
    throw new Error('groupName is required.');
  }

  if (isDefined(messageText) && !isString(messageText)) {
    throw new Error('messageText must be text.');
  }

  const memberHandles = [
    ...new Set(splitMembers(members).map(parseTelegramHandleOrThrow)),
  ];

  if (!isNonEmptyArray(memberHandles)) {
    throw new Error('members needs at least one Telegram username or user id.');
  }

  const { unipileAccountId } = await findTelegramActionSenderOrThrow({
    connectedAccountId,
    senderAccount,
    context,
  });

  const resolvedUserIds: string[] = [];

  for (const handle of memberHandles) {
    resolvedUserIds.push(
      await resolveTelegramUserId({ unipileAccountId, handle, deadlineAtMs }),
    );
  }

  const memberUserIds = [...new Set(resolvedUserIds)];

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
  universalIdentifier: TELEGRAM_CREATE_GROUP_ACTION_UNIVERSAL_IDENTIFIER,
  name: 'telegram-create-group-action',
  description:
    'Creates a Telegram group from a connected Telegram account with the given usernames or user ids, and optionally posts a first message.',
  timeoutSeconds: TELEGRAM_SEND_MESSAGE_TIMEOUT_SECONDS,
  toolTriggerSettings: {
    inputSchema: {
      type: 'object',
      properties: {
        groupName: { type: 'string' },
        members: {
          type: 'string',
          description: 'Comma-separated Telegram usernames or user ids.',
        },
        messageText: { type: 'string', description: 'Optional first message.' },
        senderAccount: TELEGRAM_SENDER_ACCOUNT_TOOL_INPUT_SCHEMA_PROPERTY,
      },
      required: ['groupName', 'members'],
    },
  },
  workflowActionTriggerSettings: {
    label: 'Create Group',
    icon: 'IconBrandTelegram',
    inputSchema: [
      {
        type: 'object',
        properties: {
          connectedAccountId: TELEGRAM_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
          groupName: { type: 'string', label: 'Group name' },
          members: {
            type: 'string',
            label: 'Member usernames or user ids, comma-separated',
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
  handler: telegramCreateGroupActionHandler,
});
