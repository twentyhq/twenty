import { createHash } from 'node:crypto';

import { isNonEmptyString } from '@sniptt/guards';

import { WHATSAPP_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappIngestedMessage } from 'src/logic-functions/types/whatsapp-ingested-message.type';
import { emitWhatsappEvent } from 'src/logic-functions/utils/emit-whatsapp-event.util';
import { findPersonIdsByWhatsappPhone } from 'src/logic-functions/utils/find-person-ids-by-whatsapp-phone.util';
import { getWhatsappPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';

export const emitWhatsappMessageReadEvent = async ({
  connectedAccountId,
  accountPhoneNumber,
  isGroupChat,
  ingestedMessage,
  readerUserId,
  readAt,
}: {
  connectedAccountId: string;
  accountPhoneNumber: string;
  isGroupChat: boolean;
  ingestedMessage: Pick<
    WhatsappIngestedMessage,
    'messageId' | 'messageThreadId'
  >;
  readerUserId: string;
  readAt: string;
}): Promise<void> => {
  const readerPhoneNumber = getWhatsappPhoneHandle({ id: readerUserId });
  const [readerPersonId] = isNonEmptyString(readerPhoneNumber)
    ? await findPersonIdsByWhatsappPhone(readerPhoneNumber)
    : [];

  await emitWhatsappEvent({
    eventUniversalIdentifier: WHATSAPP_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
    // One run per reader of a message, even on webhook retries. Reader ids hold `@`, which occurrence ids refuse
    id: `whatsapp-message-read.${createHash('sha256')
      .update(
        `${connectedAccountId}.${ingestedMessage.messageId}.${readerUserId}`,
      )
      .digest('hex')}`,
    properties: {
      connectedAccountId,
      accountPhoneNumber,
      messageId: ingestedMessage.messageId,
      messageThreadId: ingestedMessage.messageThreadId,
      ...(isNonEmptyString(readerPersonId) ? { readerPersonId } : {}),
      ...(isNonEmptyString(readerPhoneNumber) ? { readerPhoneNumber } : {}),
      isGroupChat,
      readAt,
    },
  });
};
