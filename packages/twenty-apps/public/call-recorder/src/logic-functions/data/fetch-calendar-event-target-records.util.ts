import { isUndefined } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { TWENTY_PAGE_SIZE } from 'src/logic-functions/constants/twenty-page-size';
import {
  fetchAllNodes,
  type ConnectionPage,
} from 'src/logic-functions/data/fetch-all-nodes.util';
import { type InboxThreadRecord } from 'src/logic-functions/types/inbox-thread-record.type';
import { getString } from 'src/logic-functions/utils/get-string.util';

type CalendarEventTargetNode = {
  targetPersonId?: string | null;
  targetCompanyId?: string | null;
  targetOpportunityId?: string | null;
};

export const fetchCalendarEventTargetRecords = async ({
  client,
  calendarEventId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  calendarEventId: string;
}): Promise<InboxThreadRecord[]> => {
  const calendarEventTargets = await fetchAllNodes<CalendarEventTargetNode>(
    async (afterCursor) => {
      const queryResult = await client.query({
        calendarEventTargets: {
          __args: {
            filter: { calendarEventId: { eq: calendarEventId } },
            first: TWENTY_PAGE_SIZE,
            ...(isUndefined(afterCursor) ? {} : { after: afterCursor }),
          },
          pageInfo: { hasNextPage: true, endCursor: true },
          edges: {
            node: {
              targetPersonId: true,
              targetCompanyId: true,
              targetOpportunityId: true,
            },
          },
        },
      });

      return queryResult.calendarEventTargets as
        | ConnectionPage<CalendarEventTargetNode>
        | undefined;
    },
  );

  const records = calendarEventTargets.flatMap(
    (calendarEventTarget): InboxThreadRecord[] =>
      (
        [
          ['person', calendarEventTarget.targetPersonId],
          ['company', calendarEventTarget.targetCompanyId],
          ['opportunity', calendarEventTarget.targetOpportunityId],
        ] as const
      ).flatMap(([objectNameSingular, recordId]) => {
        const definedRecordId = getString(recordId);

        return isUndefined(definedRecordId)
          ? []
          : [{ objectNameSingular, recordId: definedRecordId }];
      }),
  );

  return [
    ...new Map(
      records.map((record) => [
        `${record.objectNameSingular}:${record.recordId}`,
        record,
      ]),
    ).values(),
  ];
};
