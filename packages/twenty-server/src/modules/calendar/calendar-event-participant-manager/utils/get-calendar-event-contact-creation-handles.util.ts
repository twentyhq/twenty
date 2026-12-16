import { type CalendarChannelContactAutoCreationPolicy } from 'twenty-shared/types';

import { isCalendarEventCoveredByContactAutoCreationPolicy } from 'src/modules/calendar/calendar-event-participant-manager/utils/is-calendar-event-covered-by-contact-auto-creation-policy.util';
import { type FetchedCalendarEvent } from 'src/modules/calendar/common/types/fetched-calendar-event.type';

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
