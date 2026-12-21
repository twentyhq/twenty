import {
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  defineEvent,
} from 'twenty-sdk/define';

import { INSTAGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: INSTAGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageRead',
  label: 'On message read',
  description:
    'Someone read a message a connected Instagram account sent, in a conversation imported into Twenty.',
  icon: 'IconBrandInstagram',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: {
        type: 'string',
        format: 'connection',
        label: 'Account',
      },
      accountUsername: { type: 'string', label: 'Account username' },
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
      readerUsername: {
        type: 'string',
        label: 'Reader username',
        description: 'Left out when Instagram does not tell who read it.',
      },
      isGroupChat: { type: 'boolean', label: 'Group conversation' },
      readAt: { type: 'string', format: 'date-time', label: 'Read at' },
    },
    required: [
      'connectedAccountId',
      'accountUsername',
      'messageId',
      'messageThreadId',
      'isGroupChat',
      'readAt',
    ],
  },
});
