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
    'Someone read a message a connected WhatsApp account sent, in a conversation imported into Twenty.',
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
