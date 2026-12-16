import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramIngestedMessage } from 'src/logic-functions/types/instagram-ingested-message.type';
import { emitInstagramEvent } from 'src/logic-functions/utils/emit-instagram-event.util';
import { formatInstagramHandle } from 'src/utils/format-instagram-handle.util';

export const emitInstagramMessageReceivedEvent = ({
  connectedAccountId,
  accountHandle,
  isGroupChat,
  ingestedMessage,
}: {
  connectedAccountId: string;
  accountHandle: string;
  isGroupChat: boolean;
  ingestedMessage: Omit<InstagramIngestedMessage, 'externalId'>;
}): Promise<void> =>
  emitInstagramEvent({
    eventUniversalIdentifier:
      INSTAGRAM_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries ingest a message again: a stable id runs each workflow once
    id: `instagram-message-received.${connectedAccountId}.${ingestedMessage.messageId}`,
    properties: {
      connectedAccountId,
      accountUsername: formatInstagramHandle(accountHandle),
      messageId: ingestedMessage.messageId,
      messageThreadId: ingestedMessage.messageThreadId,
      ...(isDefined(ingestedMessage.senderPersonId)
        ? { senderPersonId: ingestedMessage.senderPersonId }
        : {}),
      senderUsername: formatInstagramHandle(ingestedMessage.senderHandle),
      isGroupChat,
      receivedAt: ingestedMessage.receivedAt.toISOString(),
    },
  });
