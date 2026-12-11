import { type Event } from '@microsoft/microsoft-graph-types';
import { isNonEmptyString } from '@sniptt/guards';

// Without a Prefer: outlook.timezone header, Graph returns UTC times with no offset.
export const getMicrosoftCalendarEventStartTime = (
  event: Pick<Event, 'start'>,
): number | null => {
  const startDateTime = event.start?.dateTime;

  return isNonEmptyString(startDateTime)
    ? Date.parse(`${startDateTime}Z`)
    : null;
};
