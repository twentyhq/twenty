import { enqueueJobs } from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { INSTAGRAM_HISTORY_IMPORT_CONTACTS_JOB_LIMITER } from 'src/constants/instagram-history-import-scheduling.constant';
import { INSTAGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { type InstagramImportChatContactsJobPayload } from 'src/logic-functions/types/instagram-import-chat-contacts-job-payload.type';
import { getInstagramHistoryImportChatJobId } from 'src/logic-functions/utils/get-instagram-history-import-job-id.util';

export const enqueueInstagramImportChatContactsJob = async ({
  payload,
  delayMs,
}: {
  payload: InstagramImportChatContactsJobPayload;
  delayMs?: number;
}): Promise<void> => {
  await enqueueJobs({
    logicFunctionUniversalIdentifier:
      INSTAGRAM_IMPORT_CHAT_CONTACTS_UNIVERSAL_IDENTIFIER,
    jobs: [
      {
        jobId: getInstagramHistoryImportChatJobId({
          kind: 'CONTACTS',
          payload,
        }),
        payload,
      },
    ],
    ...(isDefined(delayMs) && delayMs > 0
      ? { delayMs }
      : { limiter: INSTAGRAM_HISTORY_IMPORT_CONTACTS_JOB_LIMITER }),
  });
};
