import { enqueueJobs } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_HISTORY_IMPORT_MESSAGES_JOB_LIMITER } from 'src/constants/messenger-history-import.constant';
import { MESSENGER_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerImportChatMessagesJobPayload } from 'src/logic-functions/types/messenger-import-chat-messages-job-payload.type';
import { getMessengerHistoryImportChatJobId } from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';

export const enqueueMessengerImportChatMessagesJob = async ({
  payload,
  delayMs,
}: {
  payload: MessengerImportChatMessagesJobPayload;
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      MESSENGER_IMPORT_CHAT_MESSAGES_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getMessengerHistoryImportChatJobId({
          kind: 'MESSAGES',
          payload,
        }),
        payload,
      },
    ],
    ...(isDefined(delayMs) && delayMs > 0
      ? { delayMs }
      : { limiter: MESSENGER_HISTORY_IMPORT_MESSAGES_JOB_LIMITER }),
  });
};
