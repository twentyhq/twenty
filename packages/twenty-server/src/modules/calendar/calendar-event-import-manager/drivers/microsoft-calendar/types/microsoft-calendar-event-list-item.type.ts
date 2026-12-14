import { type Event } from '@microsoft/microsoft-graph-types';

export type MicrosoftCalendarEventListItem = Pick<Event, 'type' | 'start'> & {
  id: string;
  '@removed'?: { reason: string };
};
