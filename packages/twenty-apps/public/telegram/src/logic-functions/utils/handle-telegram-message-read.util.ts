import { isNonEmptyString } from '@sniptt/guards';
import { listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramWebhookEventResult } from 'src/logic-functions/types/telegram-webhook-event-result.type';
import { buildTelegramEventId } from 'src/logic-functions/utils/build-telegram-event-id.util';
import { emitTelegramEvent } from 'src/logic-functions/utils/emit-telegram-event.util';
import { findPersonIdsByTelegramHandle } from 'src/logic-functions/utils/find-person-ids-by-telegram-handle.util';
import { findTelegramMessageByExternalId } from 'src/logic-functions/utils/find-telegram-message-by-external-id.util';
import { getTelegramChatCounterparts } from 'src/logic-functions/utils/get-telegram-chat-counterparts.util';
import { getTelegramHandle } from 'src/logic-functions/utils/get-telegram-handle.util';
import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { isTelegramChatSelected } from 'src/logic-functions/utils/is-telegram-chat-selected.util';
import { isTelegramGroupChat } from 'src/logic-functions/utils/is-telegram-group-chat.util';
import { type UnipileMessageReceipt } from 'src/unipile/types/unipile-message-receipt.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';

export const handleTelegramMessageRead = async ({
  connectedAccountId,
  unipileAccountId,
  receipt,
  deadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  receipt: UnipileMessageReceipt;
  deadlineAtMs: number;
}): Promise<TelegramWebhookEventResult & { isMessageMissing?: true }> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getTelegramSettings(connectedAccountId);

  if (!isTelegramChatSelected({ settings, chatId: receipt.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const message = await findTelegramMessageByExternalId({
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
  const reader = getTelegramChatCounterparts(chat).find(
    (user) => user.id === receipt.user_id,
  );
  const readerTelegramHandle = getTelegramHandle(
    reader ?? { id: receipt.user_id },
  );
  const [readerPersonId] = isNonEmptyString(readerTelegramHandle)
    ? await findPersonIdsByTelegramHandle(readerTelegramHandle)
    : [];

  await emitTelegramEvent({
    eventUniversalIdentifier: TELEGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries deliver a receipt again: a stable id runs each workflow once
    id: buildTelegramEventId({
      eventName: 'message-read',
      stableParts: [connectedAccountId, message.messageId, receipt.user_id],
    }),
    properties: {
      connectedAccountId,
      accountTelegramHandle: channel.handle,
      messageId: message.messageId,
      messageThreadId: message.messageThreadId,
      ...(isNonEmptyString(readerPersonId) ? { readerPersonId } : {}),
      ...(isNonEmptyString(readerTelegramHandle)
        ? { readerTelegramHandle }
        : {}),
      isGroupChat: isTelegramGroupChat(chat),
      readAt: receipt.timestamp,
    },
  });

  return { handled: true };
};
