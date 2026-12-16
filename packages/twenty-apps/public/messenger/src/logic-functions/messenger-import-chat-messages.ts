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
import { MESSENGER_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerHistoryImportChatJobResult } from 'src/logic-functions/types/messenger-history-import-chat-job-result.type';
import { type MessengerImportChatMessagesJobPayload } from 'src/logic-functions/types/messenger-import-chat-messages-job-payload.type';
import { finishMessengerHistoryImportChat } from 'src/logic-functions/utils/finish-messenger-history-import-chat.util';
import { getActiveMessengerHistoryImportState } from 'src/logic-functions/utils/get-active-messenger-history-import-state.util';
import { getNextMessengerChatMessagesPage } from 'src/logic-functions/utils/get-next-messenger-chat-messages-page.util';
import { handleMessengerHistoryImportChatJobError } from 'src/logic-functions/utils/handle-messenger-history-import-chat-job-error.util';
import { ingestMessengerChatMessages } from 'src/logic-functions/utils/ingest-messenger-chat-messages.util';
import { recordMessengerHistoryImportChatJobFailure } from 'src/logic-functions/utils/record-messenger-history-import-chat-job-failure.util';
import { scheduleMessengerHistoryImportChatJob } from 'src/logic-functions/utils/schedule-messenger-history-import-chat-job.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

const importChatMessagesPage = async ({
  payload,
  attachmentDeadlineAtMs,
}: {
  payload: MessengerImportChatMessagesJobPayload;
  attachmentDeadlineAtMs: number;
}): Promise<MessengerHistoryImportChatJobResult> => {
  const { connectedAccountId, runId, chat, cursor, offset, pageIndex } =
    payload;
  const connection = await getConnection(connectedAccountId);
  const unipileAccountId = connection.externalAccountId;
  const [channel] = await listMessageChannels({ connectedAccountId });

  if (!isNonEmptyString(unipileAccountId) || !isDefined(channel)) {
    throw new Error(
      `Messenger connection ${connectedAccountId} has no Unipile account or message channel`,
    );
  }

  const page = await listUnipileChatMessagesPage({
    accountId: unipileAccountId,
    chatId: chat.id,
    cursor,
    offset,
  });

  const { ingestedMessageCount, importedAttachmentCount } =
    await ingestMessengerChatMessages({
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

  const nextPage = getNextMessengerChatMessagesPage({
    page,
    cursor,
    offset,
    oldestMessage: payload.oldestMessage,
    repeatedPageCount: payload.repeatedPageCount,
  });

  console.log(
    `[messenger] history run ${runId} conversation ${chat.id} page ${pageIndex}: ${page.items.length} messages fetched (${page.items[0]?.timestamp ?? '-'} to ${page.items[page.items.length - 1]?.timestamp ?? '-'}), ${ingestedMessageCount} imported, ${importedAttachmentCount} attachments imported, ${isNonEmptyString(page.nextCursor) ? 'next cursor given' : 'no next cursor'}${isDefined(nextPage?.offset) ? `, next page at offset ${nextPage.offset}` : ''}`,
  );

  if (isDefined(nextPage)) {
    const isScheduled = await scheduleMessengerHistoryImportChatJob({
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

  const isActive = await finishMessengerHistoryImportChat({
    connectedAccountId,
    runId,
    chatId: chat.id,
    status: hasImportedMessages ? 'IMPORTED' : 'SKIPPED',
  });

  return { status: isActive ? 'COMPLETED' : 'CANCELLED' };
};

export const messengerImportChatMessagesHandler = async (
  payload: MessengerImportChatMessagesJobPayload,
  context?: Pick<LogicFunctionExecutionContext, 'retryCount' | 'maxRetries'>,
): Promise<MessengerHistoryImportChatJobResult> => {
  const invokedAt = Date.now();

  if (!isDefined(await getActiveMessengerHistoryImportState(payload))) {
    console.log(
      `[messenger] history run ${payload.runId}: messages skipped, the run is no longer active`,
    );

    return { status: 'CANCELLED' };
  }

  try {
    return await importChatMessagesPage({
      payload,
      attachmentDeadlineAtMs:
        invokedAt +
        MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS * 1000 -
        MESSENGER_ATTACHMENT_DEADLINE_MARGIN_MILLISECONDS,
    });
  } catch (error) {
    return handleMessengerHistoryImportChatJobError({
      job: { kind: 'MESSAGES', payload },
      error,
      context,
    });
  }
};

export default defineLogicFunction({
  universalIdentifier: MESSENGER_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER,
  name: 'messenger-import-chat-messages',
  description:
    'Imports one page of messages of a past Messenger conversation, most recent first, then queues the next page.',
  timeoutSeconds: MESSENGER_IMPORT_HISTORY_TIMEOUT_SECONDS,
  retryLimit: MESSENGER_HISTORY_IMPORT_CHAT_JOB_RETRY_LIMIT,
  handler: messengerImportChatMessagesHandler,
  onJobFailure: async ({
    payload,
    error,
  }: LogicFunctionJobFailure<MessengerImportChatMessagesJobPayload>) => {
    await recordMessengerHistoryImportChatJobFailure({
      job: { kind: 'MESSAGES', payload },
      message: error.message,
    });
  },
});
