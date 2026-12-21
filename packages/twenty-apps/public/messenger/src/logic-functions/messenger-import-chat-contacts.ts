import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  listMessageChannels,
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/messenger-attachments.constant';
import {
  MESSENGER_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT,
  MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS,
} from 'src/constants/messenger-history-import.constant';
import { MESSENGER_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerHistoryImportChatJobResult } from 'src/logic-functions/types/messenger-history-import-chat-job-result.type';
import { type MessengerImportChatContactsJobPayload } from 'src/logic-functions/types/messenger-import-chat-contacts-job-payload.type';
import { finishMessengerHistoryImportChat } from 'src/logic-functions/utils/finish-messenger-history-import-chat.util';
import { getActiveMessengerHistoryImportState } from 'src/logic-functions/utils/get-active-messenger-history-import-state.util';
import { getMessengerChatCounterparts } from 'src/logic-functions/utils/get-messenger-chat-counterparts.util';
import { getMessengerSettings } from 'src/logic-functions/utils/get-messenger-settings.util';
import { hasMessengerUserSentMessage } from 'src/logic-functions/utils/has-messenger-user-sent-message.util';
import { handleMessengerHistoryImportChatJobError } from 'src/logic-functions/utils/handle-messenger-history-import-chat-job-error.util';
import { resolveMessengerChatPersons } from 'src/logic-functions/utils/resolve-messenger-chat-persons.util';
import { setMessengerChatPersonAvatars } from 'src/logic-functions/utils/set-messenger-chat-person-avatars.util';
import { importMessengerChatMessagesPage } from 'src/logic-functions/utils/import-messenger-chat-messages-page.util';
import { isMessengerChatSelected } from 'src/logic-functions/utils/is-messenger-chat-selected.util';
import { isMessengerGroupChat } from 'src/logic-functions/utils/is-messenger-group-chat.util';
import { recordMessengerHistoryImportChatJobFailure } from 'src/logic-functions/utils/record-messenger-history-import-chat-job-failure.util';
import { scheduleNextMessengerHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-messenger-history-import-contacts.util';
import { toMessengerCounterparts } from 'src/logic-functions/utils/to-messenger-counterparts.util';
import { withMessengerGroupParticipants } from 'src/logic-functions/utils/with-messenger-group-participants.util';
import { getUnipileChatIfExists } from 'src/unipile/utils/get-unipile-chat-if-exists.util';

const importChatContacts = async ({
  payload,
  deadlineAtMs,
}: {
  payload: MessengerImportChatContactsJobPayload;
  deadlineAtMs: number;
}): Promise<MessengerHistoryImportChatJobResult> => {
  const { connectedAccountId, runId } = payload;
  const logPrefix = `[messenger] history run ${runId} conversation ${payload.chat.id}`;
  const skipChat = async (
    reason: string,
  ): Promise<MessengerHistoryImportChatJobResult> => {
    console.log(`${logPrefix}: skipped, ${reason}`);

    await scheduleNextMessengerHistoryImportContacts({
      connectedAccountId,
      runId,
      afterChatId: payload.chat.id,
    });

    const isActive = await finishMessengerHistoryImportChat({
      connectedAccountId,
      runId,
      chatId: payload.chat.id,
      status: 'SKIPPED',
    });

    return { status: isActive ? 'SKIPPED' : 'CANCELLED' };
  };

  const settings = await getMessengerSettings(connectedAccountId);

  if (!isMessengerChatSelected({ settings, chatId: payload.chat.id })) {
    return skipChat('not selected');
  }

  const unipileAccountId = (await getConnection(connectedAccountId))
    .externalAccountId;
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isNonEmptyString(unipileAccountId) || !isDefined(channel)) {
    throw new Error(
      `Messenger connection ${connectedAccountId} has no Unipile account or message channel`,
    );
  }

  // Some listed conversations come without their participants
  const fetchedChat =
    getMessengerChatCounterparts(payload.chat).length > 0
      ? payload.chat
      : await getUnipileChatIfExists({
          accountId: unipileAccountId,
          chatId: payload.chat.id,
        });

  if (!isDefined(fetchedChat)) {
    return skipChat('it no longer exists');
  }

  const chat = await withMessengerGroupParticipants({
    unipileAccountId,
    chat: fetchedChat,
    deadlineAtMs,
  });
  const chatCounterparts = getMessengerChatCounterparts(chat);
  const counterparts = toMessengerCounterparts(chatCounterparts);

  console.log(
    `${logPrefix}: ${chat.is_group ? 'group' : '1to1'}, ${counterparts.length} of ${chatCounterparts.length} participants have a visible username${fetchedChat === payload.chat ? '' : ', fetched again as its listing came without participants'}`,
  );

  if (counterparts.length === 0) {
    return skipChat('no participant has a visible username');
  }

  const chatPersons = await resolveMessengerChatPersons({
    settings,
    counterparts,
    hasUserSentMessage: () =>
      hasMessengerUserSentMessage({
        accountId: unipileAccountId,
        chatId: chat.id,
        channelHandle: channel.handle,
        counterparts,
        deadlineAtMs,
      }),
    isGroupChat: isMessengerGroupChat(chat),
  });

  if (!isDefined(chatPersons)) {
    return skipChat('no contact to import it to');
  }

  await setMessengerChatPersonAvatars({
    counterparts,
    personIdByHandle: chatPersons.personIdByHandle,
    deadlineAtMs,
  });

  console.log(
    `${logPrefix}: ${chatPersons.matchedPersonCount} people matched, ${chatPersons.createdPersonCount} people created`,
  );

  // Deselecting the conversation while its avatars download cancels the run
  if (!isDefined(await getActiveMessengerHistoryImportState(payload))) {
    console.log(`${logPrefix}: messages skipped, the run is no longer active`);

    return { status: 'CANCELLED' };
  }

  // The first page lands with its people, older pages follow through the messages queue
  const firstPageResult = await importMessengerChatMessagesPage({
    payload: {
      connectedAccountId,
      runId,
      chat,
      counterparts,
      personIdByHandle: Object.fromEntries(chatPersons.personIdByHandle),
      pageIndex: 0,
    },
    attachmentDeadlineAtMs: deadlineAtMs,
  });

  await scheduleNextMessengerHistoryImportContacts({
    connectedAccountId,
    runId,
    afterChatId: chat.id,
  });

  return firstPageResult;
};

export const messengerImportChatContactsHandler = async (
  payload: MessengerImportChatContactsJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<MessengerHistoryImportChatJobResult> => {
  const invokedAt = Date.now();

  if (!isDefined(await getActiveMessengerHistoryImportState(payload))) {
    console.log(
      `[messenger] history run ${payload.runId} conversation ${payload.chat.id}: contacts skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  try {
    return await importChatContacts({
      payload,
      deadlineAtMs:
        invokedAt +
        MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
        MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
    });
  } catch (error) {
    return handleMessengerHistoryImportChatJobError({
      job: { kind: 'CONTACTS', payload },
      error,
      context,
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER,
  name: 'messenger-import-chat-contacts',
  description:
    'Matches or creates the people of one past Messenger conversation, imports its most recent messages, queues the older ones, then moves on to the next conversation.',
  timeoutSeconds: MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: MESSENGER_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT,
  handler: messengerImportChatContactsHandler,
  onJobFailure: ({
    payload,
    error,
  }: LogicFunctionJobFailure<MessengerImportChatContactsJobPayload>) =>
    recordMessengerHistoryImportChatJobFailure({
      job: { kind: 'CONTACTS', payload },
      message: error.message,
    }),
});
