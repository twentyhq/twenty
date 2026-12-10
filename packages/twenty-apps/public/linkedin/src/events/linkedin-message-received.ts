import {
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  defineEvent,
} from 'twenty-sdk/define';

import { LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageReceived',
  label: 'LinkedIn Message Received',
  description:
    'A connected LinkedIn account received a message, live or while its history is imported.',
  icon: 'IconBrandLinkedin',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: { type: 'string', label: 'Account ID' },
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
      senderPersonId: {
        type: 'record',
        label: 'Sender',
        description: 'Left out when the sender matches no Person.',
        objectUniversalIdentifier:
          STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.person.universalIdentifier,
      },
      senderProfileUrl: { type: 'string', label: 'Sender profile URL' },
      senderHandle: {
        type: 'string',
        label: 'Sender handle',
        description:
          'Such as john-ternus. Left out when the profile URL has none.',
      },
      receivedAt: {
        type: 'string',
        format: 'date-time',
        label: 'Received at',
      },
    },
    required: [
      'connectedAccountId',
      'accountProfileUrl',
      'messageId',
      'messageThreadId',
      'senderProfileUrl',
      'receivedAt',
    ],
  },
});
