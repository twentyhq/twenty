import { type Event } from '@microsoft/microsoft-graph-types';

export type MicrosoftCalendarEventListItem = Pick<Event, 'type'> & {
  id: string;
  start: { dateTime: string };
  '@removed'?: { reason: string };
};
