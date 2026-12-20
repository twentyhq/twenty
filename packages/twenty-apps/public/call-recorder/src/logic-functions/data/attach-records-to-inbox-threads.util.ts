import { attachRecordToInboxThread } from 'twenty-sdk/logic-function';

import { type InboxThreadRecord } from 'src/logic-functions/types/inbox-thread-record.type';
import { buildStepFailure } from 'src/logic-functions/utils/build-step-failure.util';

export const attachRecordsToInboxThreads = async ({
  threadIds,
  records,
}: {
  threadIds: string[];
  records: InboxThreadRecord[];
}): Promise<{ failedAttachmentCount: number }> => {
  let failedAttachmentCount = 0;

  for (const threadId of threadIds) {
    for (const { objectNameSingular, recordId } of records) {
      try {
        await attachRecordToInboxThread({
          threadId,
          objectNameSingular,
          recordId,
        });
      } catch (error) {
        failedAttachmentCount += 1;
        buildStepFailure(
          `inbox thread link to ${objectNameSingular} ${recordId}`,
          error,
        );
      }
    }
  }

  return { failedAttachmentCount };
};
