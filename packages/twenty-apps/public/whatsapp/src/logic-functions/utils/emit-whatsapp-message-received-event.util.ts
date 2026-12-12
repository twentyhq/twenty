import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappIngestedMessage } from 'src/logic-functions/types/whatsapp-ingested-message.type';
import { emitWhatsappEvent } from 'src/logic-functions/utils/emit-whatsapp-event.util';

export const emitWhatsappMessageReceivedEvent = ({
  connectedAccountId,
  accountPhoneNumber,
  isGroupChat,
  ingestedMessage,
}: {
  connectedAccountId: string;
  accountPhoneNumber: string;
  isGroupChat: boolean;
  ingestedMessage: Omit<WhatsappIngestedMessage, 'externalId'>;
}): Promise<void> =>
  emitWhatsappEvent({
    eventUniversalIdentifier:
      WHATSAPP_MESSAGE_RECEIVED_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries ingest a message again: a stable id runs each workflow once
    id: `whatsapp-message-received.${connectedAccountId}.${ingestedMessage.messageId}`,
    properties: {
      connectedAccountId,
      accountPhoneNumber,
      messageId: ingestedMessage.messageId,
      messageThreadId: ingestedMessage.messageThreadId,
      ...(isDefined(ingestedMessage.senderPersonId)
        ? { senderPersonId: ingestedMessage.senderPersonId }
        : {}),
      senderPhoneNumber: ingestedMessage.senderHandle,
      isGroupChat,
      receivedAt: ingestedMessage.receivedAt.toISOString(),
    },
  });
