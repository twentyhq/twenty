import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  listMessageChannels,
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/instagram-attachment-deadline-margin-milliseconds.constant';
import { INSTAGRAM_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT } from 'src/constants/instagram-history-import-chat-job-retry-limit.constant';
import { INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS } from 'src/constants/instagram-import-history-timeout-seconds.constant';
import { INSTAGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramHistoryImportChatJobResult } from 'src/logic-functions/types/instagram-history-import-chat-job-result.type';
import { type InstagramImportChatContactsJobPayload } from 'src/logic-functions/types/instagram-import-chat-contacts-job-payload.type';
import { finishInstagramHistoryImportChat } from 'src/logic-functions/utils/finish-instagram-history-import-chat.util';
import { getActiveInstagramHistoryImportState } from 'src/logic-functions/utils/get-active-instagram-history-import-state.util';
import { getInstagramChatCounterparts } from 'src/logic-functions/utils/get-instagram-chat-counterparts.util';
import { getInstagramSettings } from 'src/logic-functions/utils/get-instagram-settings.util';
import { handleInstagramHistoryImportChatJobError } from 'src/logic-functions/utils/handle-instagram-history-import-chat-job-error.util';
import { mapInstagramMessages } from 'src/logic-functions/utils/map-instagram-messages.util';
import { resolveInstagramChatPersons } from 'src/logic-functions/utils/resolve-instagram-chat-persons.util';
import { setInstagramChatPersonAvatars } from 'src/logic-functions/utils/set-instagram-chat-person-avatars.util';
import { isInstagramChatSelected } from 'src/logic-functions/utils/is-instagram-chat-selected.util';
import { isInstagramGroupChat } from 'src/logic-functions/utils/is-instagram-group-chat.util';
import { recordInstagramHistoryImportChatJobFailure } from 'src/logic-functions/utils/record-instagram-history-import-chat-job-failure.util';
import { scheduleInstagramHistoryImportChatJob } from 'src/logic-functions/utils/schedule-instagram-history-import-chat-job.util';
import { scheduleNextInstagramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-instagram-history-import-contacts.util';
import { toInstagramCounterparts } from 'src/logic-functions/utils/to-instagram-counterparts.util';
import { withInstagramGroupParticipants } from 'src/logic-functions/utils/with-instagram-group-participants.util';
import { getUnipileChatIfExists } from 'src/unipile/utils/get-unipile-chat-if-exists.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

const importChatContacts = async ({
  payload,
  deadlineAtMs,
}: {
  payload: InstagramImportChatContactsJobPayload;
  deadlineAtMs: number;
}): Promise<InstagramHistoryImportChatJobResult> => {
  const { connectedAccountId, runId } = payload;
  const logPrefix = `[instagram] history run ${runId} conversation ${payload.chat.id}`;
  const skipChat = async (
    reason: string,
  ): Promise<InstagramHistoryImportChatJobResult> => {
    console.log(`${logPrefix}: skipped, ${reason}`);

    await scheduleNextInstagramHistoryImportContacts({
      connectedAccountId,
      runId,
      afterChatId: payload.chat.id,
    });

    const isActive = await finishInstagramHistoryImportChat({
      connectedAccountId,
      runId,
      chatId: payload.chat.id,
      status: 'SKIPPED',
    });

    return { status: isActive ? 'SKIPPED' : 'CANCELLED' };
  };

  const settings = await getInstagramSettings(connectedAccountId);

  if (!isInstagramChatSelected({ settings, chatId: payload.chat.id })) {
    return skipChat('not selected');
  }

  const unipileAccountId = (await getConnection(connectedAccountId))
    .externalAccountId;
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isNonEmptyString(unipileAccountId) || !isDefined(channel)) {
    throw new Error(
      `Instagram connection ${connectedAccountId} has no Unipile account or message channel`,
    );
  }

  // Some listed conversations come without their participants
  const fetchedChat =
    getInstagramChatCounterparts(payload.chat).length > 0
      ? payload.chat
      : await getUnipileChatIfExists({
          accountId: unipileAccountId,
          chatId: payload.chat.id,
        });

  if (!isDefined(fetchedChat)) {
    return skipChat('it no longer exists');
  }

  const chat = await withInstagramGroupParticipants({
    unipileAccountId,
    chat: fetchedChat,
    deadlineAtMs,
  });
  const chatCounterparts = getInstagramChatCounterparts(chat);
  const counterparts = toInstagramCounterparts(chatCounterparts);

  console.log(
    `${logPrefix}: ${chat.is_group ? 'group' : '1to1'}, ${counterparts.length} of ${chatCounterparts.length} participants have a visible username${fetchedChat === payload.chat ? '' : ', fetched again as its listing came without participants'}`,
  );

  if (counterparts.length === 0) {
    return skipChat('no participant has a visible username');
  }

  const chatPersons = await resolveInstagramChatPersons({
    settings,
    counterparts,
    hasUserSentMessage: async () => {
      const { items } = await listUnipileChatMessagesPage({
        accountId: unipileAccountId,
        chatId: chat.id,
      });

      return mapInstagramMessages({
        messages: items,
        channelHandle: channel.handle,
        counterparts,
      }).some(({ message }) => message.is_sender);
    },
    isGroupChat: isInstagramGroupChat(chat),
  });

  if (!isDefined(chatPersons) || chatPersons.personIdByHandle.size === 0) {
    return skipChat('no contact to import it to');
  }

  await setInstagramChatPersonAvatars({
    counterparts,
    personIdByHandle: chatPersons.personIdByHandle,
    deadlineAtMs,
  });

  console.log(
    `${logPrefix}: ${chatPersons.matchedPersonCount} people matched, ${chatPersons.createdPersonCount} people created`,
  );

  await scheduleNextInstagramHistoryImportContacts({
    connectedAccountId,
    runId,
    afterChatId: chat.id,
  });

  const isScheduled = await scheduleInstagramHistoryImportChatJob({
    job: {
      kind: 'MESSAGES',
      payload: {
        connectedAccountId,
        runId,
        chat,
        counterparts,
        personIdByHandle: Object.fromEntries(chatPersons.personIdByHandle),
        pageIndex: 0,
      },
    },
  });

  return { status: isScheduled ? 'CONTINUED' : 'CANCELLED' };
};

export const instagramImportChatContactsHandler = async (
  payload: InstagramImportChatContactsJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<InstagramHistoryImportChatJobResult> => {
  const invokedAt = Date.now();

  if (!isDefined(await getActiveInstagramHistoryImportState(payload))) {
    console.log(
      `[instagram] history run ${payload.runId} conversation ${payload.chat.id}: contacts skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  try {
    return await importChatContacts({
      payload,
      deadlineAtMs:
        invokedAt +
        INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
        INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
    });
  } catch (error) {
    return handleInstagramHistoryImportChatJobError({
      job: { kind: 'CONTACTS', payload },
      error,
      context,
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER,
  name: 'instagram-import-chat-contacts',
  description:
    'Matches or creates the people of one past Instagram conversation, queues the import of its messages when it has at least one person, then moves on to the next conversation.',
  timeoutSeconds: INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: INSTAGRAM_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT,
  handler: instagramImportChatContactsHandler,
  onJobFailure: ({
    payload,
    error,
  }: LogicFunctionJobFailure<InstagramImportChatContactsJobPayload>) =>
    recordInstagramHistoryImportChatJobFailure({
      job: { kind: 'CONTACTS', payload },
      message: error.message,
    }),
});
