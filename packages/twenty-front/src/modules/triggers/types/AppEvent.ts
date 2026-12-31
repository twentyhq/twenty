import { type EventType } from '@/settings/data-model/event-types/types/EventType';

export type AppEvent = EventType & {
  applicationName?: string;
  isSystemEvent: boolean;
};
