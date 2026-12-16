import { type CoreApiClient } from 'twenty-client-sdk/core';

import { MILLISECONDS_PER_MINUTE } from 'src/logic-functions/constants/milliseconds-per-minute';
import { fetchCalendarEventsByFilter } from 'src/logic-functions/data/fetch-calendar-events-by-filter.util';
import { computeCallRecordingIdForMeeting } from 'src/logic-functions/domain/compute-call-recording-id-for-meeting.util';
import { computeRealMeetingKey } from 'src/logic-functions/domain/compute-real-meeting-key.util';

const LOOKAHEAD_MS = 24 * 60 * MILLISECONDS_PER_MINUTE;

export const hasUpcomingCalendarEventForCallRecording = async ({
  client,
  callRecordingId,
  now,
}: {
  client: Pick<CoreApiClient, 'query'>;
  callRecordingId: string;
  now: Date;
}): Promise<boolean> => {
  const upcomingCalendarEvents = await fetchCalendarEventsByFilter(client, {
    isCanceled: { eq: false },
    and: [
      { startsAt: { gte: now.toISOString() } },
      {
        startsAt: { lte: new Date(now.getTime() + LOOKAHEAD_MS).toISOString() },
      },
    ],
  });

  return upcomingCalendarEvents.some(
    ({ id, conferenceLinkUrl, description, iCalUid, startsAt }) =>
      computeCallRecordingIdForMeeting(
        computeRealMeetingKey({
          calendarEventId: id,
          conferenceLinkUrl,
          description,
          iCalUid,
          startsAt,
        }),
      ) === callRecordingId,
  );
};
