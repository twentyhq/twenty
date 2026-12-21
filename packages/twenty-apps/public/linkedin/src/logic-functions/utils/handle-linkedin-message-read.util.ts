import { emitEvent, listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT } from 'src/constants/linkedin-daily-profile-lookup-limit.constant';
import { LINKEDIN_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type LinkedinWebhookEventResult } from 'src/logic-functions/types/linkedin-webhook-event-result.type';
import { buildLinkedinEventId } from 'src/logic-functions/utils/build-linkedin-event-id.util';
import { buildLinkedinProfileHandle } from 'src/logic-functions/utils/build-linkedin-profile-handle.util';
import { createLinkedinCounterpartResolver } from 'src/logic-functions/utils/create-linkedin-counterpart-resolver.util';
import { findLinkedinMessageByExternalId } from 'src/logic-functions/utils/find-linkedin-message-by-external-id.util';
import { getLinkedinChatCounterparts } from 'src/logic-functions/utils/get-linkedin-chat-counterparts.util';
import { getLinkedinProfileIdentifier } from 'src/logic-functions/utils/get-linkedin-profile-identifier.util';
import { getLinkedinSettings } from 'src/logic-functions/utils/get-linkedin-settings.util';
import { isLinkedinChatSelected } from 'src/logic-functions/utils/is-linkedin-chat-selected.util';
import { matchLinkedinParticipantPersonId } from 'src/logic-functions/utils/match-linkedin-participant-person-id.util';
import { type UnipileMessageReceipt } from 'src/unipile/types/unipile-message-receipt.type';
import { getUnipileChat } from 'src/unipile/utils/get-unipile-chat.util';

export const handleLinkedinMessageRead = async ({
  connectedAccountId,
  unipileAccountId,
  receipt,
  deadlineAtMs,
}: {
  connectedAccountId: string;
  unipileAccountId: string;
  receipt: UnipileMessageReceipt;
  deadlineAtMs: number;
}): Promise<LinkedinWebhookEventResult & { isMessageMissing?: true }> => {
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isDefined(channel)) {
    return { handled: false, reason: 'Connection has no message channel' };
  }

  const settings = await getLinkedinSettings(connectedAccountId);

  if (!isLinkedinChatSelected({ settings, chatId: receipt.chat_id })) {
    return { handled: false, reason: 'Conversation is not selected' };
  }

  const message = await findLinkedinMessageByExternalId({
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
  const chatReader = getLinkedinChatCounterparts(chat).find(
    (counterpart) => counterpart.id === receipt.user_id,
  );

  if (!isDefined(chatReader)) {
    return { handled: false, reason: 'Reader is not in the conversation' };
  }

  const reader = await createLinkedinCounterpartResolver(unipileAccountId, {
    dailyLookupLimit: LINKEDIN_DAILY_PROFILE_LOOKUP_LIMIT,
    deadlineAtMs,
  })({ user: chatReader });
  const readerPersonId = await matchLinkedinParticipantPersonId({
    user: reader,
    isNameMatchingEnabled: settings.isNameMatchingEnabled,
  });
  const readerProfileUrl = buildLinkedinProfileHandle(reader);
  const readerHandle = getLinkedinProfileIdentifier(readerProfileUrl);
  const accountProfileHandle = getLinkedinProfileIdentifier(channel.handle);

  await emitEvent({
    eventUniversalIdentifier: LINKEDIN_MESSAGE_READ_EVENT_UNIVERSAL_IDENTIFIER,
    // Webhook retries deliver a receipt again: a stable id runs each workflow once
    id: buildLinkedinEventId({
      eventName: 'message-read',
      stableParts: [connectedAccountId, message.messageId, receipt.user_id],
    }),
    properties: {
      connectedAccountId,
      accountProfileUrl: channel.handle,
      ...(isDefined(accountProfileHandle) ? { accountProfileHandle } : {}),
      messageId: message.messageId,
      messageThreadId: message.messageThreadId,
      ...(isDefined(readerPersonId) ? { readerPersonId } : {}),
      readerProfileUrl,
      ...(isDefined(readerHandle) ? { readerHandle } : {}),
      readAt: receipt.timestamp,
    },
  });

  return { handled: true };
};
