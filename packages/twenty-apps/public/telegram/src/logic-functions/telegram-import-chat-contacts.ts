import { isNonEmptyString } from '@sniptt/guards';
import { defineLogicFunction } from 'twenty-sdk/define';
import {
  getConnection,
  listMessageChannels,
  type LogicFunctionExecutionContext,
  type LogicFunctionJobFailure,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS } from 'src/constants/telegram-attachment-deadline-margin-milliseconds.constant';
import { TELEGRAM_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT } from 'src/constants/telegram-history-import-chat-job-retry-limit.constant';
import { TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS } from 'src/constants/telegram-import-history-timeout-seconds.constant';
import { TELEGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramHistoryImportChatJobResult } from 'src/logic-functions/types/telegram-history-import-chat-job-result.type';
import { type TelegramImportChatContactsJobPayload } from 'src/logic-functions/types/telegram-import-chat-contacts-job-payload.type';
import { finishTelegramHistoryImportChat } from 'src/logic-functions/utils/finish-telegram-history-import-chat.util';
import { getActiveTelegramHistoryImportState } from 'src/logic-functions/utils/get-active-telegram-history-import-state.util';
import { getTelegramChatCounterparts } from 'src/logic-functions/utils/get-telegram-chat-counterparts.util';
import { getTelegramSettings } from 'src/logic-functions/utils/get-telegram-settings.util';
import { handleTelegramHistoryImportChatJobError } from 'src/logic-functions/utils/handle-telegram-history-import-chat-job-error.util';
import { mapTelegramMessages } from 'src/logic-functions/utils/map-telegram-messages.util';
import { resolveTelegramChatPersons } from 'src/logic-functions/utils/resolve-telegram-chat-persons.util';
import { setTelegramChatPersonAvatars } from 'src/logic-functions/utils/set-telegram-chat-person-avatars.util';
import { isTelegramChatSelected } from 'src/logic-functions/utils/is-telegram-chat-selected.util';
import { isTelegramGroupChat } from 'src/logic-functions/utils/is-telegram-group-chat.util';
import { recordTelegramHistoryImportChatJobFailure } from 'src/logic-functions/utils/record-telegram-history-import-chat-job-failure.util';
import { scheduleTelegramHistoryImportChatJob } from 'src/logic-functions/utils/schedule-telegram-history-import-chat-job.util';
import { scheduleNextTelegramHistoryImportContacts } from 'src/logic-functions/utils/schedule-next-telegram-history-import-contacts.util';
import { toTelegramCounterparts } from 'src/logic-functions/utils/to-telegram-counterparts.util';
import { withTelegramGroupParticipants } from 'src/logic-functions/utils/with-telegram-group-participants.util';
import { getUnipileChatIfExists } from 'src/unipile/utils/get-unipile-chat-if-exists.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

const importChatContacts = async ({
  payload,
  deadlineAtMs,
}: {
  payload: TelegramImportChatContactsJobPayload;
  deadlineAtMs: number;
}): Promise<TelegramHistoryImportChatJobResult> => {
  const { connectedAccountId, runId } = payload;
  const logPrefix = `[telegram] history run ${runId} conversation ${payload.chat.id}`;
  const skipChat = async (
    reason: string,
  ): Promise<TelegramHistoryImportChatJobResult> => {
    console.log(`${logPrefix}: skipped, ${reason}`);

    await scheduleNextTelegramHistoryImportContacts({
      connectedAccountId,
      runId,
      afterChatId: payload.chat.id,
    });

    const isActive = await finishTelegramHistoryImportChat({
      connectedAccountId,
      runId,
      chatId: payload.chat.id,
      status: 'SKIPPED',
    });

    return { status: isActive ? 'SKIPPED' : 'CANCELLED' };
  };

  const settings = await getTelegramSettings(connectedAccountId);

  if (!isTelegramChatSelected({ settings, chatId: payload.chat.id })) {
    return skipChat('not selected');
  }

  const unipileAccountId = (await getConnection(connectedAccountId))
    .externalAccountId;
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isNonEmptyString(unipileAccountId) || !isDefined(channel)) {
    throw new Error(
      `Telegram connection ${connectedAccountId} has no Unipile account or message channel`,
    );
  }

  // Some listed conversations come without their participants
  const fetchedChat =
    getTelegramChatCounterparts(payload.chat).length > 0
      ? payload.chat
      : await getUnipileChatIfExists({
          accountId: unipileAccountId,
          chatId: payload.chat.id,
        });

  if (!isDefined(fetchedChat)) {
    return skipChat('it no longer exists');
  }

  const chat = await withTelegramGroupParticipants({
    unipileAccountId,
    chat: fetchedChat,
    deadlineAtMs,
  });
  const chatCounterparts = getTelegramChatCounterparts(chat);
  const counterparts = toTelegramCounterparts(chatCounterparts);

  console.log(
    `${logPrefix}: ${chat.is_group ? 'group' : '1to1'}, ${counterparts.length} of ${chatCounterparts.length} participants have a Telegram username or user id${fetchedChat === payload.chat ? '' : ', fetched again as its listing came without participants'}`,
  );

  if (counterparts.length === 0) {
    return skipChat('no participant has a Telegram username or user id');
  }

  const chatPersons = await resolveTelegramChatPersons({
    settings,
    counterparts,
    hasUserSentMessage: async () => {
      const { items } = await listUnipileChatMessagesPage({
        accountId: unipileAccountId,
        chatId: chat.id,
      });

      return mapTelegramMessages({
        messages: items,
        channelHandle: channel.handle,
        counterparts,
      }).some(({ message }) => message.is_sender);
    },
    isGroupChat: isTelegramGroupChat(chat),
  });

  if (!isDefined(chatPersons) || chatPersons.personIdByHandle.size === 0) {
    return skipChat('no contact to import it to');
  }

  await setTelegramChatPersonAvatars({
    counterparts,
    personIdByHandle: chatPersons.personIdByHandle,
    deadlineAtMs,
  });

  console.log(
    `${logPrefix}: ${chatPersons.matchedPersonCount} people matched, ${chatPersons.createdPersonCount} people created`,
  );

  await scheduleNextTelegramHistoryImportContacts({
    connectedAccountId,
    runId,
    afterChatId: chat.id,
  });

  const isScheduled = await scheduleTelegramHistoryImportChatJob({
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

export const telegramImportChatContactsHandler = async (
  payload: TelegramImportChatContactsJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<TelegramHistoryImportChatJobResult> => {
  const invokedAt = Date.now();

  if (!isDefined(await getActiveTelegramHistoryImportState(payload))) {
    console.log(
      `[telegram] history run ${payload.runId} conversation ${payload.chat.id}: contacts skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  try {
    return await importChatContacts({
      payload,
      deadlineAtMs:
        invokedAt +
        TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
        TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
    });
  } catch (error) {
    return handleTelegramHistoryImportChatJobError({
      job: { kind: 'CONTACTS', payload },
      error,
      context,
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER,
  name: 'telegram-import-chat-contacts',
  description:
    'Matches or creates the people of one past Telegram conversation, queues the import of its messages when it has at least one person, then moves on to the next conversation.',
  timeoutSeconds: TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: TELEGRAM_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT,
  handler: telegramImportChatContactsHandler,
  onJobFailure: ({
    payload,
    error,
  }: LogicFunctionJobFailure<TelegramImportChatContactsJobPayload>) =>
    recordTelegramHistoryImportChatJobFailure({
      job: { kind: 'CONTACTS', payload },
      message: error.message,
    }),
});
