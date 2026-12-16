import { isNonEmptyString } from '@sniptt/guards';
import { listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { WHATSAPP_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type WhatsappWebhookEventResult } from 'src/logic-functions/types/whatsapp-webhook-event-result.type';
import { buildWhatsappEventId } from 'src/logic-functions/utils/build-whatsapp-event-id.util';
import { emitWhatsappEvent } from 'src/logic-functions/utils/emit-whatsapp-event.util';
import { findPersonIdsByWhatsappPhone } from 'src/logic-functions/utils/find-person-ids-by-whatsapp-phone.util';
import { findWhatsappMessageByExternalId } from 'src/logic-functions/utils/find-whatsapp-message-by-external-id.util';
import { getWhatsappPhoneHandle } from 'src/logic-functions/utils/get-whatsapp-phone-handle.util';
import { getWhatsappSettings } from 'src/logic-functions/utils/get-whatsapp-settings.util';
import { isWhatsappChatSelected } from 'src/logic-functions/utils/is-whatsapp-chat-selected.util';
import { isWhatsappGroupChat } from 'src/logic-functions/utils/is-whatsapp-group-chat.util';
import { type UnipileMessageReceipt } from 'src/unipile/types/unipile-message-receipt.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';

export const handleWhatsappMessageRead = async ({
  connectedAccountId,
  unipileAccountId,
  receipt,
  deadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  receipt: UnipileMessageReceipt;
  deadlineAtMs: number;
}): Promise<WhatsappWebhookEventResult & { isMessageMissing?: true }> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getWhatsappSettings(connectedAccountId);

  if (!isWhatsappChatSelected({ settings, chatId: receipt.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const message = await findWhatsappMessageByExternalId({
    messageChannelId: channel.id,
    messageExternalId: receipt.message_id,
  });

  if (!isDefined(message)) {
    return {
      handled: false,
      reason: 'Message is not in Twenty',
      isMessageMissing: true,
    };
  }

  if (!message.isOutgoing) {
    return { handled: false, reason: 'Message was not sent by the account' };
  }

  const chat = await getUnipileChat({
    accountId: unipileAccountId,
    chatId: receipt.chat_id,
    deadlineAtMs,
  });
  const readerPhoneNumber = getWhatsappPhoneHandle({ id: receipt.user_id });
  const [readerPersonId] = isNonEmptyString(readerPhoneNumber)
    ? await findPersonIdsByWhatsappPhone(readerPhoneNumber)
    : [];

  await emitWhatsappEvent({
    eventUniversalIdentifier: WHATSAPP_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries deliver a receipt again: a stable id runs each workflow once
    id: buildWhatsappEventId({
      eventName: 'message-read',
      stableParts: [connectedAccountId, message.messageId, receipt.user_id],
    }),
    properties: {
      connectedAccountId,
      accountPhoneNumber: channel.handle,
      messageId: message.messageId,
      messageThreadId: message.messageThreadId,
      ...(isNonEmptyString(readerPersonId) ? { readerPersonId } : {}),
      ...(isNonEmptyString(readerPhoneNumber) ? { readerPhoneNumber } : {}),
      isGroupChat: isWhatsappGroupChat(chat),
      readAt: receipt.timestamp,
    },
  });

  return { handled: true };
};
