import { defineEvent } from 'twenty-sdk/define';

import { WHATSAPP_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: WHATSAPP_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageReceived',
  label: 'WhatsApp Message Received',
  description:
    'A connected WhatsApp account received a message in a conversation it imports. Messages brought in by a history import do not trigger it.',
  icon: 'IconBrandWhatsapp',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: { type: 'string', label: 'Account ID' },
      accountPhoneNumber: { type: 'string', label: 'Account phone number' },
      messageId: {
        type: 'string',
        label: 'Message ID',
      },
      messageThreadId: {
        type: 'string',
        label: 'Conversation ID',
      },
      senderPersonId: {
        type: 'string',
        label: 'Sender person ID',
        description: 'Left out when the sender matches no Person.',
      },
      senderPhoneNumber: { type: 'string', label: 'Sender phone number' },
      isGroupChat: { type: 'boolean', label: 'Group conversation' },
      receivedAt: {
        type: 'string',
        format: 'date-time',
        label: 'Received at',
      },
    },
    required: [
      'connectedAccountId',
      'accountPhoneNumber',
      'messageId',
      'messageThreadId',
      'senderPhoneNumber',
      'isGroupChat',
      'receivedAt',
    ],
  },
});
