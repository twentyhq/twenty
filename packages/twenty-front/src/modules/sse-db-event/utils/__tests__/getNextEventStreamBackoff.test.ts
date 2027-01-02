import { INITIAL_EVENT_STREAM_BACKOFF } from '@/sse-db-event/constants/InitialEventStreamBackoff';
import { SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS } from '@/sse-db-event/constants/SseConnectionRetryMaxWaitTimeInMs';
import { SSE_EVENT_STREAM_MIN_STABLE_LIFETIME_IN_MS } from '@/sse-db-event/constants/SseEventStreamMinStableLifetimeInMs';
import { getNextEventStreamBackoff } from '@/sse-db-event/utils/getNextEventStreamBackoff';

const NOW = 1_000_000;

const getDelayInMs = (consecutiveShortLivedStreamCount: number) =>
  getNextEventStreamBackoff({
    currentBackoff: {
      consecutiveShortLivedStreamCount,
      nextCreationAllowedAt: 0,
    },
    streamCreatedAt: NOW,
  }).nextCreationAllowedAt - NOW;

describe('getNextEventStreamBackoff', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should start over after a stable stream', () => {
    expect(
      getNextEventStreamBackoff({
        currentBackoff: {
          consecutiveShortLivedStreamCount: 5,
          nextCreationAllowedAt: NOW,
        },
        streamCreatedAt: NOW - SSE_EVENT_STREAM_MIN_STABLE_LIFETIME_IN_MS,
      }),
    ).toEqual(INITIAL_EVENT_STREAM_BACKOFF);
  });

  it('should count consecutive short-lived streams', () => {
    expect(
      getNextEventStreamBackoff({
        currentBackoff: {
          consecutiveShortLivedStreamCount: 2,
          nextCreationAllowedAt: 0,
        },
        streamCreatedAt: NOW,
      }).consecutiveShortLivedStreamCount,
    ).toBe(3);
  });

  it('should double the delay up to the maximum', () => {
    jest.spyOn(Math, 'random').mockReturnValue(1);

    expect(getDelayInMs(0)).toBe(1_000);
    expect(getDelayInMs(1)).toBe(2_000);
    expect(getDelayInMs(2)).toBe(4_000);
    expect(getDelayInMs(1_000)).toBe(SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS);
  });

  it('should spread clients over the second half of the delay', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);

    expect(getDelayInMs(2)).toBe(2_000);
  });
});
