import { type AppMessageChannel } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type MessengerIngestResult } from 'src/logic-functions/types/messenger-ingest-result.type';
import { type MessengerIngestedMessage } from 'src/logic-functions/types/messenger-ingested-message.type';
import { hasMessengerMessageContent } from 'src/logic-functions/utils/has-messenger-message-content.util';
import { ingestMessengerChatMessages } from 'src/logic-functions/utils/ingest-messenger-chat-messages.util';
import { isMessengerChatSelected } from 'src/logic-functions/utils/is-messenger-chat-selected.util';
import { isMessengerGroupChat } from 'src/logic-functions/utils/is-messenger-group-chat.util';
import { mapMessengerMessages } from 'src/logic-functions/utils/map-messenger-messages.util';
import { resolveMessengerChatPersons } from 'src/logic-functions/utils/resolve-messenger-chat-persons.util';
import { setMessengerChatPersonAvatars } from 'src/logic-functions/utils/set-messenger-chat-person-avatars.util';
import { toMessengerCounterparts } from 'src/logic-functions/utils/to-messenger-counterparts.util';
import { type MessengerSettings } from 'src/types/messenger-settings.type';
import { type UnipileChat } from 'src/unipile/types/unipile-chat.type';
import { type UnipileMessage } from 'src/unipile/types/unipile-message.type';
import { type UnipileUser } from 'src/unipile/types/unipile-user.type';

export const ingestMessengerMessages = async ({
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
  settings: MessengerSettings;
  chat: UnipileChat;
  counterparts: UnipileUser[];
  messages: UnipileMessage[];
}): Promise<
  MessengerIngestResult & { ingestedMessages: MessengerIngestedMessage[] }
> => {
  const emptyResult = {
    ingestedMessageCount: 0,
    matchedPersonCount: 0,
    createdPersonCount: 0,
    importedAttachmentCount: 0,
    ingestedMessages: [],
  };

  if (!isMessengerChatSelected({ settings, chatId: chat.id })) {
    return { ...emptyResult, skippedReason: 'NOT_SELECTED' };
  }

  const counterparts = toMessengerCounterparts(counterpartUsers);

  if (counterparts.length < counterpartUsers.length) {
    console.log(
      `[messenger] chat ${chat.id}: ${counterparts.length} of ${counterpartUsers.length} members have a visible username`,
    );
  }

  const mappedMessages = mapMessengerMessages({
    messages,
    channelHandle: channel.handle,
    counterparts,
  });

  if (mappedMessages.length === 0) {
    const hasContent = messages.some(hasMessengerMessageContent);

    return {
      ...emptyResult,
      skippedReason: hasContent ? 'NO_HANDLE' : 'NO_MESSAGES',
    };
  }

  if (counterparts.length === 0) {
    return { ...emptyResult, skippedReason: 'NO_HANDLE' };
  }

  const chatPersons = await resolveMessengerChatPersons({
    settings,
    counterparts,
    hasUserSentMessage: async () =>
      mappedMessages.some(({ message }) => message.is_sender),
    isGroupChat: isMessengerGroupChat(chat),
  });

  if (!isDefined(chatPersons)) {
    return { ...emptyResult, skippedReason: 'NO_CONTACT' };
  }

  const ingestResult = await ingestMessengerChatMessages({
    unipileAccountId,
    attachmentDeadlineAtMs,
    channel,
    chat,
    counterparts,
    personIdByHandle: chatPersons.personIdByHandle,
    messages: mappedMessages.map(({ message }) => message),
  });

  await setMessengerChatPersonAvatars({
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
