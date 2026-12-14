import {
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  defineEvent,
} from 'twenty-sdk/define';

import { LINKEDIN_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: LINKEDIN_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageRead',
  label: 'LinkedIn Message Read',
  description:
    'Someone read a message a connected LinkedIn account sent, in a conversation imported into Twenty.',
  icon: 'IconBrandLinkedin',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: {
        type: 'string',
        format: 'connection',
        label: 'Account',
      },
      accountProfileUrl: { type: 'string', label: 'Account profile URL' },
      accountProfileHandle: {
        type: 'string',
        label: 'Account handle',
        description:
          'Such as john-ternus. Left out when the profile URL has none.',
      },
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
      readerProfileUrl: { type: 'string', label: 'Reader profile URL' },
      readerHandle: {
        type: 'string',
        label: 'Reader handle',
        description:
          'Such as john-ternus. Left out when the profile URL has none.',
      },
      readAt: {
        type: 'string',
        format: 'date-time',
        label: 'Read at',
      },
    },
    required: [
      'connectedAccountId',
      'accountProfileUrl',
      'messageId',
      'messageThreadId',
      'readerProfileUrl',
      'readAt',
    ],
  },
});
