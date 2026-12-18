import { defineEvent } from 'twenty-sdk/define';

import { TELEGRAM_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: TELEGRAM_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageReceived',
  label: 'On message received',
  description:
    'A connected Telegram account received a new message in a conversation it imports. Messages imported from its history emit none.',
  icon: 'IconBrandTelegram',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: {
        type: 'string',
        format: 'connection',
        label: 'Account',
      },
      accountTelegramHandle: {
        type: 'string',
        label: 'Account Telegram handle',
      },
      messageId: { type: 'string', format: 'uuid', label: 'Message ID' },
      messageThreadId: {
        type: 'string',
        format: 'uuid',
        label: 'Conversation ID',
      },
      senderPersonId: {
        type: 'string',
        format: 'uuid',
        label: 'Sender person ID',
        description: 'Left out when the sender matches no Person.',
      },
      senderTelegramHandle: { type: 'string', label: 'Sender Telegram handle' },
      isGroupChat: { type: 'boolean', label: 'Group conversation' },
      receivedAt: {
        type: 'string',
        format: 'date-time',
        label: 'Received at',
      },
    },
    required: [
      'connectedAccountId',
      'accountTelegramHandle',
      'messageId',
      'messageThreadId',
      'senderTelegramHandle',
      'isGroupChat',
      'receivedAt',
    ],
  },
});
