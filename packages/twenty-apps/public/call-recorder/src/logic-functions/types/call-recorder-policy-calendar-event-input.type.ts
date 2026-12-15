import { type CalendarEventParticipant } from 'src/logic-functions/types/calendar-event-participant.type';

// Domain read shape: wire composites are flattened and absence is undefined.
export type CallRecorderPolicyCalendarEventInput = {
  id: string;
  isCanceled: boolean;
  startsAt: string | undefined;
  endsAt: string | undefined;
  iCalUid: string | undefined;
  conferenceLinkUrl: string | undefined;
  description: string | undefined;
  callRecorderPreference: string | undefined;
  calendarChannelIds: string[];
  participants: CalendarEventParticipant[];
  hasUnlistedParticipants: boolean;
};
