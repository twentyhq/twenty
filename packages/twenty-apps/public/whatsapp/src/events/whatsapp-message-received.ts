import { defineEvent } from 'twenty-sdk/define';

import { WHATSAPP_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: WHATSAPP_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageReceived',
  label: 'WhatsApp Message Received',
  description:
    'A connected WhatsApp account received a new message in a conversation it imports. Messages imported from its history emit none.',
  icon: 'IconBrandWhatsapp',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: {
        type: 'string',
        format: 'connection',
        label: 'Account',
      },
      accountPhoneNumber: { type: 'string', label: 'Account phone number' },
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
