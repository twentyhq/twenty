import { isUndefined } from '@sniptt/guards';
import { type CoreApiClient } from 'twenty-client-sdk/core';

import { TWENTY_PAGE_SIZE } from 'src/logic-functions/constants/twenty-page-size';
import {
  fetchAllNodes,
  type ConnectionPage,
} from 'src/logic-functions/data/fetch-all-nodes.util';
import { type FollowUpAttendee } from 'src/logic-functions/types/follow-up-attendee.type';
import { normalizeOptionalString } from 'src/logic-functions/utils/normalize-optional-string.util';

type CalendarEventParticipantNode = {
  handle?: string | null;
  displayName?: string | null;
  isOrganizer?: boolean | null;
  personId?: string | null;
  workspaceMemberId?: string | null;
};

export const fetchFollowUpAttendees = async ({
  client,
  calendarEventId,
}: {
  client: Pick<CoreApiClient, 'query'>;
  calendarEventId: string;
}): Promise<FollowUpAttendee[]> => {
  const participants = await fetchAllNodes<CalendarEventParticipantNode>(
    async (afterCursor) => {
      const queryResult = await client.query({
        calendarEventParticipants: {
          __args: {
            filter: { calendarEventId: { eq: calendarEventId } },
            first: TWENTY_PAGE_SIZE,
            ...(isUndefined(afterCursor) ? {} : { after: afterCursor }),
          },
          pageInfo: { hasNextPage: true, endCursor: true },
          edges: {
            node: {
              handle: true,
              displayName: true,
              isOrganizer: true,
              personId: true,
              workspaceMemberId: true,
            },
          },
        },
      });

      return queryResult.calendarEventParticipants as
        | ConnectionPage<CalendarEventParticipantNode>
        | undefined;
    },
  );

  return participants.map((participant) => ({
    name: normalizeOptionalString(participant.displayName),
    email: normalizeOptionalString(participant.handle),
    isOrganizer: participant.isOrganizer === true,
    personId: normalizeOptionalString(participant.personId),
    workspaceMemberId: normalizeOptionalString(participant.workspaceMemberId),
  }));
};
