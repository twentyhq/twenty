import { type EventStreamBackoff } from '@/sse-db-event/types/EventStreamBackoff';

export const INITIAL_EVENT_STREAM_BACKOFF: EventStreamBackoff = {
  consecutiveShortLivedStreamCount: 0,
  nextCreationAllowedAt: 0,
};
