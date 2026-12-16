import { defineLogicFunction } from 'twenty-sdk/define';
import {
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
import { getActiveMessengerHistoryImportState } from 'src/logic-functions/utils/get-active-messenger-history-import-state.util';
import { importMessengerChatMessagesPage } from 'src/logic-functions/utils/import-messenger-chat-messages-page.util';
import { handleMessengerHistoryImportChatJobError } from 'src/logic-functions/utils/handle-messenger-history-import-chat-job-error.util';
import { recordMessengerHistoryImportChatJobFailure } from 'src/logic-functions/utils/record-messenger-history-import-chat-job-failure.util';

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
    return await importMessengerChatMessagesPage({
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
