import { defineEvent } from 'twenty-sdk/define';

import { MESSENGER_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: MESSENGER_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageReceived',
  label: 'On message received',
  description:
    'A connected Messenger account received a new message in a conversation it imports. Messages imported from its history emit none.',
  icon: 'IconBrandMessenger',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: {
        type: 'string',
        format: 'connection',
        label: 'Account',
      },
      accountUsername: { type: 'string', label: 'Account username' },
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
      senderUsername: { type: 'string', label: 'Sender username' },
      isGroupChat: { type: 'boolean', label: 'Group conversation' },
      receivedAt: {
        type: 'string',
        format: 'date-time',
        label: 'Received at',
      },
    },
    required: [
      'connectedAccountId',
      'accountUsername',
      'messageId',
      'messageThreadId',
      'senderUsername',
      'isGroupChat',
      'receivedAt',
    ],
  },
});
