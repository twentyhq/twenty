import { isNonEmptyString } from '@sniptt/guards';

import { type FetchedCalendarEvent } from 'src/modules/calendar/common/types/fetched-calendar-event.type';

// CalDAV leaves organizerHandle empty and flags the organizer among participants instead
export const isCalendarEventOrganizedByChannel = ({
  fetchedCalendarEvent: { organizerHandle, participants },
  channelHandles,
}: {
  fetchedCalendarEvent: Pick<
    FetchedCalendarEvent,
    'organizerHandle' | 'participants'
  >;
  channelHandles: string[];
}): boolean =>
  isNonEmptyString(organizerHandle)
    ? channelHandles.includes(organizerHandle.toLowerCase())
    : participants.some(
        ({ isOrganizer, handle }) =>
          isOrganizer && channelHandles.includes(handle.toLowerCase()),
      );
