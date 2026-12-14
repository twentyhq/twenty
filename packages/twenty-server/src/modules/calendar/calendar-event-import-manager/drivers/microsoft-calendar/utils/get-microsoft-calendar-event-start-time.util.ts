import { type Event } from '@microsoft/microsoft-graph-types';

// Without a Prefer: outlook.timezone header, Graph returns UTC times with no offset.
export const getMicrosoftCalendarEventStartTime = (
  event: Pick<Event, 'start'>,
): number => Date.parse(`${event.start?.dateTime}Z`);
