import {
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  defineEvent,
} from 'twenty-sdk/define';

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
        type: 'record',
        label: 'Message',
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.message.universalIdentifier,
      },
      messageThreadId: {
        type: 'record',
        label: 'Conversation',
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.messageThread
            .universalIdentifier,
      },
      readerPersonId: {
        type: 'record',
        label: 'Reader',
        description: 'Left out when the reader matches no Person.',
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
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
