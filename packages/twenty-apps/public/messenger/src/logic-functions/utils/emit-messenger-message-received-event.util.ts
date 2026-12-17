import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerIngestedMessage } from 'src/logic-functions/types/messenger-ingested-message.type';
import { emitMessengerEvent } from 'src/logic-functions/utils/emit-messenger-event.util';
import { formatMessengerHandle } from 'src/utils/format-messenger-handle.util';

export const emitMessengerMessageReceivedEvent = ({
  connectedAccountId,
  accountHandle,
  isGroupChat,
  ingestedMessage,
}: {
  connectedAccountId: string;
  accountHandle: string;
  isGroupChat: boolean;
  ingestedMessage: Omit<MessengerIngestedMessage, 'externalId'>;
}): Promise<void> =>
  emitMessengerEvent({
    eventUniversalIdentifier:
      MESSENGER_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries ingest a message again: a stable id runs each workflow once
    id: `messenger-message-received.${connectedAccountId}.${ingestedMessage.messageId}`,
    properties: {
      connectedAccountId,
      accountUsername: formatMessengerHandle(accountHandle),
      messageId: ingestedMessage.messageId,
      messageThreadId: ingestedMessage.messageThreadId,
      ...(isDefined(ingestedMessage.senderPersonId)
        ? { senderPersonId: ingestedMessage.senderPersonId }
        : {}),
      senderUsername: formatMessengerHandle(ingestedMessage.senderHandle),
      isGroupChat,
      receivedAt: ingestedMessage.receivedAt.toISOString(),
    },
  });
