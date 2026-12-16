import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramIngestedMessage } from 'src/logic-functions/types/telegram-ingested-message.type';
import { emitTelegramEvent } from 'src/logic-functions/utils/emit-telegram-event.util';

export const emitTelegramMessageReceivedEvent = ({
  connectedAccountId,
  accountTelegramHandle,
  isGroupChat,
  ingestedMessage,
}: {
  connectedAccountId: string;
  accountTelegramHandle: string;
  isGroupChat: boolean;
  ingestedMessage: Omit<TelegramIngestedMessage, 'externalId'>;
}): Promise<void> =>
  emitTelegramEvent({
    eventUniversalIdentifier:
      TELEGRAM_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries ingest a message again: a stable id runs each workflow once
    id: `telegram-message-received.${connectedAccountId}.${ingestedMessage.messageId}`,
    properties: {
      connectedAccountId,
      accountTelegramHandle,
      messageId: ingestedMessage.messageId,
      messageThreadId: ingestedMessage.messageThreadId,
      ...(isDefined(ingestedMessage.senderPersonId)
        ? { senderPersonId: ingestedMessage.senderPersonId }
        : {}),
      senderTelegramHandle: ingestedMessage.senderHandle,
      isGroupChat,
      receivedAt: ingestedMessage.receivedAt.toISOString(),
    },
  });
