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
import { INSTAGRAM_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramHistoryImportChatJobResult } from 'src/logic-functions/types/instagram-history-import-chat-job-result.type';
import { type InstagramImportChatMessagesJobPayload } from 'src/logic-functions/types/instagram-import-chat-messages-job-payload.type';
import { type InstagramLegacyImportHistoryJobPayload } from 'src/logic-functions/types/instagram-legacy-import-history-job-payload.type';
import { finishInstagramHistoryImportChat } from 'src/logic-functions/utils/finish-instagram-history-import-chat.util';
import { getActiveInstagramHistoryImportState } from 'src/logic-functions/utils/get-active-instagram-history-import-state.util';
import { getNextInstagramChatMessagesPage } from 'src/logic-functions/utils/get-next-instagram-chat-messages-page.util';
import { handleInstagramHistoryImportChatJobError } from 'src/logic-functions/utils/handle-instagram-history-import-chat-job-error.util';
import { ingestInstagramChatMessages } from 'src/logic-functions/utils/ingest-instagram-chat-messages.util';
import { recordInstagramHistoryImportChatJobFailure } from 'src/logic-functions/utils/record-instagram-history-import-chat-job-failure.util';
import { scheduleInstagramHistoryImportChatJob } from 'src/logic-functions/utils/schedule-instagram-history-import-chat-job.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

const importChatMessagesPage = async ({
  payload,
  attachmentDeadlineAtMs,
}: {
  payload: InstagramImportChatMessagesJobPayload;
  attachmentDeadlineAtMs: number;
}): Promise<InstagramHistoryImportChatJobResult> => {
  const { connectedAccountId, runId, chat, cursor, offset, pageIndex } =
    payload;
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isNonEmptyString(unipileAccountId) || !isDefined(channel)) {
    throw new Error(
      `Instagram connection ${connectedAccountId} has no Unipile account or message channel`,
    );
  }

  const page = await listUnipileChatMessagesPage({
    accountId: unipileAccountId,
    chatId: chat.id,
    cursor,
    offset,
  });

  const { ingestedMessageCount, importedAttachmentCount } =
    await ingestInstagramChatMessages({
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

  const nextPage = getNextInstagramChatMessagesPage({
    page,
    cursor,
    offset,
    oldestMessage: payload.oldestMessage,
    repeatedPageCount: payload.repeatedPageCount,
  });

  console.log(
    `[instagram] history run ${runId} conversation ${chat.id} page ${pageIndex}: ${page.items.length} messages fetched (${page.items[0]?.timestamp ?? '-'} to ${page.items[page.items.length - 1]?.timestamp ?? '-'}), ${ingestedMessageCount} imported, ${importedAttachmentCount} attachments imported, ${isNonEmptyString(page.nextCursor) ? 'next cursor given' : 'no next cursor'}${isDefined(nextPage?.offset) ? `, next page at offset ${nextPage.offset}` : ''}`,
  );

  if (isDefined(nextPage)) {
    const isScheduled = await scheduleInstagramHistoryImportChatJob({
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

  const isActive = await finishInstagramHistoryImportChat({
    connectedAccountId,
    runId,
    chatId: chat.id,
    status: hasImportedMessages ? 'IMPORTED' : 'SKIPPED',
  });

  return { status: isActive ? 'COMPLETED' : 'CANCELLED' };
};

export const instagramImportChatMessagesHandler = async (
  payload:
    | InstagramImportChatMessagesJobPayload
    | InstagramLegacyImportHistoryJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<InstagramHistoryImportChatJobResult> => {
  const invokedAt = Date.now();

  if (
    !('chat' in payload) ||
    !isDefined(await getActiveInstagramHistoryImportState(payload))
  ) {
    console.log(
      `[instagram] history run ${payload.runId}: messages skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  try {
    return await importChatMessagesPage({
      payload,
      attachmentDeadlineAtMs:
        invokedAt +
        INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
        INSTAGRAM_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
    });
  } catch (error) {
    return handleInstagramHistoryImportChatJobError({
      job: { kind: 'MESSAGES', payload },
      error,
      context,
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: INSTAGRAM_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER,
  name: 'instagram-import-chat-messages',
  description:
    'Imports one page of messages of a past Instagram conversation, most recent first, then queues the next page.',
  timeoutSeconds: INSTAGRAM_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: INSTAGRAM_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT,
  handler: instagramImportChatMessagesHandler,
  onJobFailure: async ({
    payload,
    error,
  }: LogicFunctionJobFailure<
    InstagramImportChatMessagesJobPayload | InstagramLegacyImportHistoryJobPayload
  >) => {
    if ('chat' in payload) {
      await recordInstagramHistoryImportChatJobFailure({
        job: { kind: 'MESSAGES', payload },
        message: error.message,
      });
    }
  },
});
