import { CalendarChannelContactAutoCreationPolicy } from 'twenty-shared/types';
import { assertUnreachable } from 'twenty-shared/utils';

import { type FetchedCalendarEvent } from 'src/modules/calendar/common/types/fetched-calendar-event.type';

const isCalendarEventCoveredByContactAutoCreationPolicy = ({
  calendarEvent,
  channelHandles,
  contactAutoCreationPolicy,
}: {
  calendarEvent: Pick<FetchedCalendarEvent, 'organizerHandle' | 'participants'>;
  channelHandles: string[];
  contactAutoCreationPolicy: CalendarChannelContactAutoCreationPolicy;
}): boolean => {
  // Microsoft only fills organizerHandle, CalDAV only flags the organizer participant
  const isChannelOrganizer =
    channelHandles.includes(calendarEvent.organizerHandle) ||
    calendarEvent.participants.some(
      ({ handle, isOrganizer }) =>
        isOrganizer && channelHandles.includes(handle),
    );

  switch (contactAutoCreationPolicy) {
    case CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT_AND_ORGANIZER:
      return true;
    case CalendarChannelContactAutoCreationPolicy.AS_ORGANIZER:
      return isChannelOrganizer;
    case CalendarChannelContactAutoCreationPolicy.AS_PARTICIPANT:
      return !isChannelOrganizer;
    case CalendarChannelContactAutoCreationPolicy.NONE:
      return false;
    default:
      return assertUnreachable(contactAutoCreationPolicy);
  }
};

export const getCalendarEventContactCreationHandles = ({
  fetchedCalendarEvents,
  channelHandles,
  contactAutoCreationPolicy,
}: {
  fetchedCalendarEvents: FetchedCalendarEvent[];
  channelHandles: string[];
  contactAutoCreationPolicy: CalendarChannelContactAutoCreationPolicy;
}): string[] =>
  fetchedCalendarEvents
    .filter((calendarEvent) =>
      isCalendarEventCoveredByContactAutoCreationPolicy({
        calendarEvent,
        channelHandles,
        contactAutoCreationPolicy,
      }),
    )
    .flatMap(({ participants, resourceHandles }) =>
      participants
        .map(({ handle }) => handle)
        .filter((handle) => !resourceHandles.includes(handle)),
    );
