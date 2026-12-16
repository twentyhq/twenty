import { type AppMessageChannel } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type TelegramIngestResult } from 'src/logic-functions/types/telegram-ingest-result.type';
import { type TelegramIngestedMessage } from 'src/logic-functions/types/telegram-ingested-message.type';
import { ingestTelegramChatMessages } from 'src/logic-functions/utils/ingest-telegram-chat-messages.util';
import { isTelegramChatSelected } from 'src/logic-functions/utils/is-telegram-chat-selected.util';
import { isTelegramGroupChat } from 'src/logic-functions/utils/is-telegram-group-chat.util';
import { mapTelegramMessages } from 'src/logic-functions/utils/map-telegram-messages.util';
import { resolveTelegramChatPersons } from 'src/logic-functions/utils/resolve-telegram-chat-persons.util';
import { setTelegramChatPersonAvatars } from 'src/logic-functions/utils/set-telegram-chat-person-avatars.util';
import { toTelegramCounterparts } from 'src/logic-functions/utils/to-telegram-counterparts.util';
import { type TelegramSettings } from 'src/types/telegram-settings.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const ingestTelegramMessages = async ({
  unipileAccountId,
  attachmentDeadlineAtMs,
  channel,
  settings,
  chat,
  counterparts: counterpartUsers,
  messages,
}: {
  unipileAccountId: string;
  attachmentDeadlineAtMs: number;
  channel: Pick<AppMessageChannel, 'id' | 'handle'>;
  settings: TelegramSettings;
  chat: UnipileChat;
  counterparts: UnipileUser[];
  messages: UnipileMessage[];
}): Promise<
  TelegramIngestResult & { ingestedMessages: TelegramIngestedMessage[] }
> => {
  const emptyResult = {
    ingestedMessageCount: 0,
    matchedPersonCount: 0,
    createdPersonCount: 0,
    importedAttachmentCount: 0,
    ingestedMessages: [],
  };

  if (!isTelegramChatSelected({ settings, chatId: chat.id })) {
    return { ...emptyResult, skippedReason: 'NOT_SELECTED' };
  }

  const counterparts = toTelegramCounterparts(counterpartUsers);

  if (counterparts.length < counterpartUsers.length) {
    console.log(
      `[telegram] chat ${chat.id}: ${counterparts.length} of ${counterpartUsers.length} members have a Telegram username or user id`,
    );
  }

  const mappedMessages = mapTelegramMessages({
    messages,
    channelHandle: channel.handle,
    counterparts,
  });

  if (mappedMessages.length === 0) {
    const hasContent = messages.some(
      (message) => !message.is_event && !message.is_deleted,
    );

    return {
      ...emptyResult,
      skippedReason: hasContent ? 'NO_HANDLE' : 'NO_MESSAGES',
    };
  }

  if (counterparts.length === 0) {
    return { ...emptyResult, skippedReason: 'NO_HANDLE' };
  }

  const chatPersons = await resolveTelegramChatPersons({
    settings,
    counterparts,
    hasUserSentMessage: async () =>
      mappedMessages.some(({ message }) => message.is_sender),
    isGroupChat: isTelegramGroupChat(chat),
  });

  if (!isDefined(chatPersons)) {
    return { ...emptyResult, skippedReason: 'NO_CONTACT' };
  }

  const ingestResult = await ingestTelegramChatMessages({
    unipileAccountId,
    attachmentDeadlineAtMs,
    channel,
    chat,
    counterparts,
    personIdByHandle: chatPersons.personIdByHandle,
    messages: mappedMessages.map(({ message }) => message),
  });

  await setTelegramChatPersonAvatars({
    counterparts,
    personIdByHandle: chatPersons.personIdByHandle,
    deadlineAtMs: attachmentDeadlineAtMs,
  });

  return {
    ...ingestResult,
    matchedPersonCount: chatPersons.matchedPersonCount,
    createdPersonCount: chatPersons.createdPersonCount,
  };
};
