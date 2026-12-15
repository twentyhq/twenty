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
import { TELEGRAM_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramHistoryImportChatJobResult } from 'src/logic-functions/types/telegram-history-import-chat-job-result.type';
import { type TelegramImportChatMessagesJobPayload } from 'src/logic-functions/types/telegram-import-chat-messages-job-payload.type';
import { type TelegramLegacyImportHistoryJobPayload } from 'src/logic-functions/types/telegram-legacy-import-history-job-payload.type';
import { finishTelegramHistoryImportChat } from 'src/logic-functions/utils/finish-telegram-history-import-chat.util';
import { getActiveTelegramHistoryImportState } from 'src/logic-functions/utils/get-active-telegram-history-import-state.util';
import { getNextTelegramChatMessagesPage } from 'src/logic-functions/utils/get-next-telegram-chat-messages-page.util';
import { handleTelegramHistoryImportChatJobError } from 'src/logic-functions/utils/handle-telegram-history-import-chat-job-error.util';
import { ingestTelegramChatMessages } from 'src/logic-functions/utils/ingest-telegram-chat-messages.util';
import { recordTelegramHistoryImportChatJobFailure } from 'src/logic-functions/utils/record-telegram-history-import-chat-job-failure.util';
import { scheduleTelegramHistoryImportChatJob } from 'src/logic-functions/utils/schedule-telegram-history-import-chat-job.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

const importChatMessagesPage = async ({
  payload,
  attachmentDeadlineAtMs,
}: {
  payload: TelegramImportChatMessagesJobPayload;
  attachmentDeadlineAtMs: number;
}): Promise<TelegramHistoryImportChatJobResult> => {
  const { connectedAccountId, runId, chat, cursor, offset, pageIndex } =
    payload;
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isNonEmptyString(unipileAccountId) || !isDefined(channel)) {
    throw new Error(
      `Telegram connection ${connectedAccountId} has no Unipile account or message channel`,
    );
  }

  const page = await listUnipileChatMessagesPage({
    accountId: unipileAccountId,
    chatId: chat.id,
    cursor,
    offset,
  });

  const { ingestedMessageCount, importedAttachmentCount } =
    await ingestTelegramChatMessages({
      unipileAccountId,
      attachmentDeadlineAtMs,
      channel,
      chat,
      counterparts: payload.counterparts,
      personIdByHandle: new Map(Object.entries(payload.personIdByHandle)),
      messages: page.items,
    });
  const hasImportedMessages =
    (payload.hasImportedMessages ?? false) || ingestedMessageCount > 0;

  const nextPage = getNextTelegramChatMessagesPage({
    page,
    cursor,
    offset,
    oldestMessage: payload.oldestMessage,
    repeatedPageCount: payload.repeatedPageCount,
  });

  console.log(
    `[telegram] history run ${runId} conversation ${chat.id} page ${pageIndex}: ${page.items.length} messages fetched (${page.items[0]?.timestamp ?? '-'} to ${page.items[page.items.length - 1]?.timestamp ?? '-'}), ${ingestedMessageCount} imported, ${importedAttachmentCount} attachments imported, ${isNonEmptyString(page.nextCursor) ? 'next cursor given' : 'no next cursor'}${isDefined(nextPage?.offset) ? `, next page at offset ${nextPage.offset}` : ''}`,
  );

  if (isDefined(nextPage)) {
    const isScheduled = await scheduleTelegramHistoryImportChatJob({
      job: {
        kind: 'MESSAGES',
        payload: {
          ...payload,
          ...nextPage,
          pageIndex: pageIndex + 1,
          hasImportedMessages,
          attempt: undefined,
        },
      },
    });

    return { status: isScheduled ? 'CONTINUED' : 'CANCELLED' };
  }

  const isActive = await finishTelegramHistoryImportChat({
    connectedAccountId,
    runId,
    chatId: chat.id,
    status: hasImportedMessages ? 'IMPORTED' : 'SKIPPED',
  });

  return { status: isActive ? 'COMPLETED' : 'CANCELLED' };
};

export const telegramImportChatMessagesHandler = async (
  payload:
    | TelegramImportChatMessagesJobPayload
    | TelegramLegacyImportHistoryJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<TelegramHistoryImportChatJobResult> => {
  const invokedAt = Date.now();

  if (
    !('chat' in payload) ||
    !isDefined(await getActiveTelegramHistoryImportState(payload))
  ) {
    console.log(
      `[telegram] history run ${payload.runId}: messages skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  try {
    return await importChatMessagesPage({
      payload,
      attachmentDeadlineAtMs:
        invokedAt +
        TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
        TELEGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
    });
  } catch (error) {
    return handleTelegramHistoryImportChatJobError({
      job: { kind: 'MESSAGES', payload },
      error,
      context,
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: TELEGRAM_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER,
  name: 'telegram-import-chat-messages',
  description:
    'Imports one page of messages of a past Telegram conversation, most recent first, then queues the next page.',
  timeoutSeconds: TELEGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: TELEGRAM_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT,
  handler: telegramImportChatMessagesHandler,
  onJobFailure: async ({
    payload,
    error,
  }: LogicFunctionJobFailure<
    TelegramImportChatMessagesJobPayload | TelegramLegacyImportHistoryJobPayload
  >) => {
    if ('chat' in payload) {
      await recordTelegramHistoryImportChatJobFailure({
        job: { kind: 'MESSAGES', payload },
        message: error.message,
      });
    }
  },
});
