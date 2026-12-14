import { defineEvent } from 'twenty-sdk/define';

import { LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: LINKEDIN_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageReceived',
  label: 'LinkedIn Message Received',
  description:
    'A connected LinkedIn account received a new message. Messages imported from its history emit none.',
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
