import { INITIAL_EVENT_STREAM_BACKOFF } from '@/sse-db-event/constants/InitialEventStreamBackoff';
import { SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS } from '@/sse-db-event/constants/SseConnectionRetryMaxWaitTimeInMs';
import { SSE_EVENT_STREAM_MIN_STABLE_LIFETIME_IN_MS } from '@/sse-db-event/constants/SseEventStreamMinStableLifetimeInMs';
import { SSE_EVENT_STREAM_RECREATION_BASE_DELAY_IN_MS } from '@/sse-db-event/constants/SseEventStreamRecreationBaseDelayInMs';
import { type EventStreamBackoff } from '@/sse-db-event/types/EventStreamBackoff';

export const getNextEventStreamBackoff = ({
  currentBackoff,
  streamCreatedAt,
}: {
  currentBackoff: EventStreamBackoff;
  streamCreatedAt: number;
}): EventStreamBackoff => {
  const now = Date.now();

  if (now - streamCreatedAt >= SSE_EVENT_STREAM_MIN_STABLE_LIFETIME_IN_MS) {
    return INITIAL_EVENT_STREAM_BACKOFF;
  }

  const maxDelayInMs = Math.min(
    SSE_EVENT_STREAM_RECREATION_BASE_DELAY_IN_MS *
      2 ** currentBackoff.consecutiveShortLivedStreamCount,
    SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS,
  );

  return {
    consecutiveShortLivedStreamCount:
      currentBackoff.consecutiveShortLivedStreamCount + 1,
    nextCreationAllowedAt:
      now + Math.round((maxDelayInMs * (1 + Math.random())) / 2),
  };
};
