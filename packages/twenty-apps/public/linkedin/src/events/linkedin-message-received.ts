import {
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  defineEvent,
} from 'twenty-sdk/define';

import { LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY } from 'src/constants/linkedin-connected-account-input-schema-property.constant';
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
      connectedAccountId: {
        ...LINKEDIN_CONNECTED_ACCOUNT_INPUT_SCHEMA_PROPERTY,
        label: 'Account',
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
      receivedAt: {
        type: 'string',
        format: 'date-time',
        label: 'Received at',
      },
    },
    required: [
      'connectedAccountId',
      'messageId',
      'messageThreadId',
      'senderProfileUrl',
      'receivedAt',
    ],
  },
});
