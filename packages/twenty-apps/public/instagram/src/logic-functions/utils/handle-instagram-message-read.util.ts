import { isNonEmptyString } from '@sniptt/guards';
import { listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramWebhookEventResult } from 'src/logic-functions/types/instagram-webhook-event-result.type';
import { buildInstagramEventId } from 'src/logic-functions/utils/build-instagram-event-id.util';
import { emitInstagramEvent } from 'src/logic-functions/utils/emit-instagram-event.util';
import { findPersonIdsByInstagramHandle } from 'src/logic-functions/utils/find-person-ids-by-instagram-handle.util';
import { findInstagramMessageByExternalId } from 'src/logic-functions/utils/find-instagram-message-by-external-id.util';
import { getInstagramChatCounterparts } from 'src/logic-functions/utils/get-instagram-chat-counterparts.util';
import { getInstagramProfileHandle } from 'src/logic-functions/utils/get-instagram-profile-handle.util';
import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { isInstagramChatSelected } from 'src/logic-functions/utils/is-instagram-chat-selected.util';
import { isInstagramGroupChat } from 'src/logic-functions/utils/is-instagram-group-chat.util';
import { type UnipileMessageReceipt } from 'src/unipile/types/unipile-message-receipt.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';
import { formatInstagramHandle } from 'src/utils/format-instagram-handle.util';

export const handleInstagramMessageRead = async ({
  connectedAccountId,
  unipileAccountId,
  receipt,
  deadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  receipt: UnipileMessageReceipt;
  deadlineAtMs: number;
}): Promise<InstagramWebhookEventResult & { isMessageMissing?: true }> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getInstagramSettings(connectedAccountId);

  if (!isInstagramChatSelected({ settings, chatId: receipt.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const message = await findInstagramMessageByExternalId({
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
  const reader = getInstagramChatCounterparts(chat).find(
    (counterpart) => counterpart.id === receipt.user_id,
  );
  const readerHandle = isDefined(reader)
    ? getInstagramProfileHandle(reader)
    : undefined;
  const [readerPersonId] = isNonEmptyString(readerHandle)
    ? await findPersonIdsByInstagramHandle(readerHandle)
    : [];

  await emitInstagramEvent({
    eventUniversalIdentifier: INSTAGRAM_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries deliver a receipt again: a stable id runs each workflow once
    id: buildInstagramEventId({
      eventName: 'message-read',
      stableParts: [connectedAccountId, message.messageId, receipt.user_id],
    }),
    properties: {
      connectedAccountId,
      accountUsername: formatInstagramHandle(channel.handle),
      messageId: message.messageId,
      messageThreadId: message.messageThreadId,
      ...(isNonEmptyString(readerPersonId) ? { readerPersonId } : {}),
      ...(isNonEmptyString(readerHandle)
        ? { readerUsername: formatInstagramHandle(readerHandle) }
        : {}),
      isGroupChat: isInstagramGroupChat(chat),
      readAt: receipt.timestamp,
    },
  });

  return { handled: true };
};
