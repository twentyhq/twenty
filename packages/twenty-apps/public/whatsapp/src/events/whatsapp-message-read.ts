import { defineEvent } from 'twenty-sdk/define';

import { WHATSAPP_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: WHATSAPP_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageRead',
  label: 'WhatsApp Message Read',
  description:
    'A message sent from a connected WhatsApp account was read. In a group conversation, each member who reads it triggers it once.',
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
      readerPersonId: {
        type: 'string',
        label: 'Reader person ID',
        description: 'Left out when the reader matches no Person.',
      },
      readerPhoneNumber: {
        type: 'string',
        label: 'Reader phone number',
        description: 'Left out when WhatsApp hides the reader’s number.',
      },
      isGroupChat: { type: 'boolean', label: 'Group conversation' },
      readAt: { type: 'string', format: 'date-time', label: 'Read at' },
    },
    required: [
      'connectedAccountId',
      'accountPhoneNumber',
      'messageId',
      'messageThreadId',
      'isGroupChat',
      'readAt',
    ],
  },
});
