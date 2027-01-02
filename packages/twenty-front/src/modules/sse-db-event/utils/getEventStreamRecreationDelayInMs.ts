import { SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS } from '@/sse-db-event/constants/SseConnectionRetryMaxWaitTimeInMs';
import { SSE_EVENT_STREAM_RECREATION_BASE_DELAY_IN_MS } from '@/sse-db-event/constants/SseEventStreamRecreationBaseDelayInMs';

export const getEventStreamRecreationDelayInMs = (
  consecutiveShortLivedStreamCount: number,
): number => {
  if (consecutiveShortLivedStreamCount === 0) {
    return 0;
  }

  const maxDelayInMs = Math.min(
    SSE_EVENT_STREAM_RECREATION_BASE_DELAY_IN_MS *
      2 ** (consecutiveShortLivedStreamCount - 1),
    SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS,
  );

  return Math.round((maxDelayInMs * (1 + Math.random())) / 2);
};
