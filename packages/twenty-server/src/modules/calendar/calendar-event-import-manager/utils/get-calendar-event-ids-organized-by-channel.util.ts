import { type FetchedParticipantWithCalendarEventId } from 'src/modules/calendar/common/types/fetched-participant-with-calendar-event-id.type';

export const getCalendarEventIdsOrganizedByChannel = ({
  participants,
  channelHandles,
}: {
  participants: FetchedParticipantWithCalendarEventId[];
  channelHandles: string[];
}): Set<string> =>
  new Set(
    participants
      .filter(
        ({ isOrganizer, handle }) =>
          isOrganizer && channelHandles.includes(handle.toLowerCase()),
      )
      .map(({ calendarEventId }) => calendarEventId),
  );
