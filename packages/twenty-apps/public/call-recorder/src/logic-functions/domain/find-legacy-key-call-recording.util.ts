import { computeCallRecordingIdForMeeting } from 'src/logic-functions/domain/compute-call-recording-id-for-meeting.util';
import { computeLegacyRealMeetingKey } from 'src/logic-functions/domain/compute-legacy-real-meeting-key.util';
import { type CalendarEventRecord } from 'src/logic-functions/types/calendar-event-record.type';
import { type CallRecordingRecord } from 'src/logic-functions/types/call-recording-record.type';

// A recording booked under a pre-canonical key keeps serving its meeting, so the key
// change does not book a second bot. Only recordings linked to the meeting's own events
// qualify: a legacy key could cover several meetings that now have distinct keys.
export const findLegacyKeyCallRecording = ({
  callRecordingId,
  meetingCalendarEvents,
  meetingCallRecordings,
}: {
  callRecordingId: string;
  meetingCalendarEvents: Pick<
    CalendarEventRecord,
    'id' | 'conferenceLinkUrl' | 'iCalUid' | 'startsAt'
  >[];
  meetingCallRecordings: CallRecordingRecord[];
}): CallRecordingRecord | undefined => {
  const legacyCallRecordingIds = new Set(
    meetingCalendarEvents.map((calendarEvent) =>
      computeCallRecordingIdForMeeting(
        computeLegacyRealMeetingKey({
          calendarEventId: calendarEvent.id,
          conferenceLinkUrl: calendarEvent.conferenceLinkUrl,
          iCalUid: calendarEvent.iCalUid,
          startsAt: calendarEvent.startsAt,
        }),
      ),
    ),
  );

  return [...meetingCallRecordings]
    .sort((firstCallRecording, secondCallRecording) =>
      firstCallRecording.id.localeCompare(secondCallRecording.id),
    )
    .find(
      (callRecording) =>
        callRecording.id !== callRecordingId &&
        legacyCallRecordingIds.has(callRecording.id),
    );
};
