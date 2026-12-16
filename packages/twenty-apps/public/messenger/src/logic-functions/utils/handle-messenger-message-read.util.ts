import { isNonEmptyString } from '@sniptt/guards';
import { listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerWebhookEventResult } from 'src/logic-functions/types/messenger-webhook-event-result.type';
import { buildMessengerEventId } from 'src/logic-functions/utils/build-messenger-event-id.util';
import { emitMessengerEvent } from 'src/logic-functions/utils/emit-messenger-event.util';
import { findPersonIdsByMessengerHandle } from 'src/logic-functions/utils/find-person-ids-by-messenger-handle.util';
import { findMessengerMessageByExternalId } from 'src/logic-functions/utils/find-messenger-message-by-external-id.util';
import { getMessengerChatCounterparts } from 'src/logic-functions/utils/get-messenger-chat-counterparts.util';
import { getMessengerProfileHandle } from 'src/logic-functions/utils/get-messenger-profile-handle.util';
import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { isMessengerGroupChat } from 'src/logic-functions/utils/is-messenger-group-chat.util';
import { resolveMessengerWebhookChat } from 'src/logic-functions/utils/resolve-messenger-webhook-chat.util';
import { type UnipileMessageReceipt } from 'src/unipile/types/unipile-message-receipt.type';
import { formatMessengerHandle } from 'src/utils/format-messenger-handle.util';

export const handleMessengerMessageRead = async ({
  connectedAccountId,
  unipileAccountId,
  receipt,
  deadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  receipt: UnipileMessageReceipt;
  deadlineAtMs: number;
}): Promise<MessengerWebhookEventResult & { isMessageMissing?: true }> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getMessengerSettings(connectedAccountId);

  const chat = await resolveMessengerWebhookChat({
    unipileAccountId,
    settings,
    chatId: receipt.chat_id,
    deadlineAtMs,
  });

  if (!isDefined(chat)) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const message = await findMessengerMessageByExternalId({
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

  const reader = getMessengerChatCounterparts(chat).find(
    (counterpart) => counterpart.id === receipt.user_id,
  );
  const readerHandle = isDefined(reader)
    ? getMessengerProfileHandle(reader)
    : undefined;
  const [readerPersonId] = isNonEmptyString(readerHandle)
    ? await findPersonIdsByMessengerHandle(readerHandle)
    : [];

  await emitMessengerEvent({
    eventUniversalIdentifier: MESSENGER_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries deliver a receipt again: a stable id runs each workflow once
    id: buildMessengerEventId({
      eventName: 'message-read',
      stableParts: [connectedAccountId, message.messageId, receipt.user_id],
    }),
    properties: {
      connectedAccountId,
      accountUsername: formatMessengerHandle(channel.handle),
      messageId: message.messageId,
      messageThreadId: message.messageThreadId,
      ...(isNonEmptyString(readerPersonId) ? { readerPersonId } : {}),
      ...(isNonEmptyString(readerHandle)
        ? { readerUsername: formatMessengerHandle(readerHandle) }
        : {}),
      isGroupChat: isMessengerGroupChat(chat),
      readAt: receipt.timestamp,
    },
  });

  return { handled: true };
};
