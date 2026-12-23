import { isNonEmptyString } from '@sniptt/guards';
import { getConnection, listMessageChannels } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { type MessengerHistoryImportChatJobResult } from 'src/logic-functions/types/messenger-history-import-chat-job-result.type';
import { type MessengerImportChatMessagesJobPayload } from 'src/logic-functions/types/messenger-import-chat-messages-job-payload.type';
import { finishMessengerHistoryImportChat } from 'src/logic-functions/utils/finish-messenger-history-import-chat.util';
import { getMessengerHistoryAttachmentDownloadBudget } from 'src/logic-functions/utils/get-messenger-history-attachment-download-budget.util';
import { getNextMessengerChatMessagesPage } from 'src/logic-functions/utils/get-next-messenger-chat-messages-page.util';
import { ingestMessengerChatMessages } from 'src/logic-functions/utils/ingest-messenger-chat-messages.util';
import { scheduleMessengerHistoryImportChatJob } from 'src/logic-functions/utils/schedule-messenger-history-import-chat-job.util';
import { listUnipileChatMessagesPage } from 'src/unipile/utils/list-unipile-chat-messages-page.util';

export const importMessengerChatMessagesPage = async ({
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
      attachmentDownloadBudget:
        getMessengerHistoryAttachmentDownloadBudget(connectedAccountId),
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
