import { enqueueJobs } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { MESSENGER_HISTORY_IMPORT_CONTACTS_JOB_LIMITER } from 'src/constants/messenger-history-import.constant';
import { MESSENGER_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type MessengerImportChatContactsJobPayload } from 'src/logic-functions/types/messenger-import-chat-contacts-job-payload.type';
import { getMessengerHistoryImportChatJobId } from 'src/logic-functions/utils/get-messenger-history-import-job-id.util';

export const enqueueMessengerImportChatContactsJob = async ({
  payload,
  delayMs,
}: {
  payload: MessengerImportChatContactsJobPayload;
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      MESSENGER_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getMessengerHistoryImportChatJobId({
          kind: 'CONTACTS',
          payload,
        }),
        payload,
      },
    ],
    ...(isDefined(delayMs) && delayMs > 0
      ? { delayMs }
      : { limiter: MESSENGER_HISTORY_IMPORT_CONTACTS_JOB_LIMITER }),
  });
};
