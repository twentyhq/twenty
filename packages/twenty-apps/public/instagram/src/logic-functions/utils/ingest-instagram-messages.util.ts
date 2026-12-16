import { type AppMessageChannel } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type InstagramIngestResult } from 'src/logic-functions/types/instagram-ingest-result.type';
import { type InstagramIngestedMessage } from 'src/logic-functions/types/instagram-ingested-message.type';
import { ingestInstagramChatMessages } from 'src/logic-functions/utils/ingest-instagram-chat-messages.util';
import { isInstagramChatSelected } from 'src/logic-functions/utils/is-instagram-chat-selected.util';
import { isInstagramGroupChat } from 'src/logic-functions/utils/is-instagram-group-chat.util';
import { mapInstagramMessages } from 'src/logic-functions/utils/map-instagram-messages.util';
import { resolveInstagramChatPersons } from 'src/logic-functions/utils/resolve-instagram-chat-persons.util';
import { setInstagramChatPersonAvatars } from 'src/logic-functions/utils/set-instagram-chat-person-avatars.util';
import { toInstagramCounterparts } from 'src/logic-functions/utils/to-instagram-counterparts.util';
import { type InstagramSettings } from 'src/types/instagram-settings.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const ingestInstagramMessages = async ({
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
  settings: InstagramSettings;
  chat: UnipileChat;
  counterparts: UnipileUser[];
  messages: UnipileMessage[];
}): Promise<
  InstagramIngestResult & { ingestedMessages: InstagramIngestedMessage[] }
> => {
  const emptyResult = {
    ingestedMessageCount: 0,
    matchedPersonCount: 0,
    createdPersonCount: 0,
    importedAttachmentCount: 0,
    ingestedMessages: [],
  };

  if (!isInstagramChatSelected({ settings, chatId: chat.id })) {
    return { ...emptyResult, skippedReason: 'NOT_SELECTED' };
  }

  const counterparts = toInstagramCounterparts(counterpartUsers);

  if (counterparts.length < counterpartUsers.length) {
    console.log(
      `[instagram] chat ${chat.id}: ${counterparts.length} of ${counterpartUsers.length} members have a visible username`,
    );
  }

  const mappedMessages = mapInstagramMessages({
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

  const chatPersons = await resolveInstagramChatPersons({
    settings,
    counterparts,
    hasUserSentMessage: async () =>
      mappedMessages.some(({ message }) => message.is_sender),
    isGroupChat: isInstagramGroupChat(chat),
  });

  if (!isDefined(chatPersons)) {
    return { ...emptyResult, skippedReason: 'NO_CONTACT' };
  }

  const ingestResult = await ingestInstagramChatMessages({
    unipileAccountId,
    attachmentDeadlineAtMs,
    channel,
    chat,
    counterparts,
    personIdByHandle: chatPersons.personIdByHandle,
    messages: mappedMessages.map(({ message }) => message),
  });

  await setInstagramChatPersonAvatars({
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
