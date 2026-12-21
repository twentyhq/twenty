import {
  STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS,
  defineEvent,
} from 'twenty-sdk/define';

import { TELEGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';

export default defineEvent({
  universalIdentifier: TELEGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
  name: 'messageRead',
  label: 'On message read',
  description:
    'Someone read a message a connected Telegram account sent, in a conversation imported into Twenty.',
  icon: 'IconBrandTelegram',
  schema: {
    type: 'object',
    properties: {
      connectedAccountId: {
        type: 'string',
        format: 'connection',
        label: 'Account',
      },
      accountTelegramHandle: {
        type: 'string',
        label: 'Account Telegram handle',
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
      readerTelegramHandle: {
        type: 'string',
        label: 'Reader Telegram handle',
        description: 'Left out when Telegram hides the reader’s number.',
      },
      isGroupChat: { type: 'boolean', label: 'Group conversation' },
      readAt: { type: 'string', format: 'date-time', label: 'Read at' },
    },
    required: [
      'connectedAccountId',
      'accountTelegramHandle',
      'messageId',
      'messageThreadId',
      'isGroupChat',
      'readAt',
    ],
  },
});
