import { isNonEmptyArray } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';
import { attachRecordToInboxThread } from 'twenty-sdk/logic-function';

import { fetchCalendarEventTargetRecords } from 'src/logic-functions/data/fetch-calendar-event-target-records.util';
import { buildStepFailure } from 'src/logic-functions/utils/build-step-failure.util';

export const attachRecordsToInboxThreads = async ({
  client,
  calendarEventId,
  threadIds,
}: {
  client: Pick<CoreApiClient, 'query'>;
  calendarEventId: string;
  threadIds: string[];
}): Promise<{ failedAttachmentCount: number }> => {
  if (!isNonEmptyArray(threadIds)) {
    return { failedAttachmentCount: 0 };
  }

  const records = await fetchCalendarEventTargetRecords({
    client,
    calendarEventId,
  });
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
