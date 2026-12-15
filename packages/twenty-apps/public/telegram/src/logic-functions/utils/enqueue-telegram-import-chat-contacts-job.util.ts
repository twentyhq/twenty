import { enqueueJobs } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { TELEGRAM_HISTORY_IMPORT_CONTACTS_JOB_LIMITER } from 'src/constants/telegram-history-import-contacts-job-limiter.constant';
import { TELEGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type TelegramImportChatContactsJobPayload } from 'src/logic-functions/types/telegram-import-chat-contacts-job-payload.type';
import { getTelegramHistoryImportChatJobId } from 'src/logic-functions/utils/get-telegram-history-import-job-id.util';

export const enqueueTelegramImportChatContactsJob = async ({
  payload,
  delayMs,
}: {
  payload: TelegramImportChatContactsJobPayload;
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      TELEGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getTelegramHistoryImportChatJobId({ kind: 'CONTACTS', payload }),
        payload,
      },
    ],
    ...(isDefined(delayMs) && delayMs > 0
      ? { delayMs }
      : { limiter: TELEGRAM_HISTORY_IMPORT_CONTACTS_JOB_LIMITER }),
  });
};
