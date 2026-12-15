import { enqueueJobs } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_HISTORY_IMPORT_MESSAGES_JOB_LIMITER } from 'src/constants/telegram-history-import-messages-job-limiter.constant';
import { TELEGRAM_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramImportChatMessagesJobPayload } from 'src/logic-functions/types/telegram-import-chat-messages-job-payload.type';
import { getTelegramHistoryImportChatJobId } from 'src/logic-functions/utils/get-telegram-history-import-job-id.util';

export const enqueueTelegramImportChatMessagesJob = async ({
  payload,
  delayMs,
}: {
  payload: TelegramImportChatMessagesJobPayload;
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      TELEGRAM_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getTelegramHistoryImportChatJobId({ kind: 'MESSAGES', payload }),
        payload,
      },
    ],
    ...(isDefined(delayMs) && delayMs > 0
      ? { delayMs }
      : { limiter: TELEGRAM_HISTORY_IMPORT_MESSAGES_JOB_LIMITER }),
  });
};
