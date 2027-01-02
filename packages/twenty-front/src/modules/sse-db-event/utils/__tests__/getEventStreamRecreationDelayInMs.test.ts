import { SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS } from '@/sse-db-event/constants/SseConnectionRetryMaxWaitTimeInMs';
import { getEventStreamRecreationDelayInMs } from '@/sse-db-event/utils/getEventStreamRecreationDelayInMs';

describe('getEventStreamRecreationDelayInMs', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should not delay a stream that replaces a stable one', () => {
    expect(getEventStreamRecreationDelayInMs(0)).toBe(0);
  });

  it('should double the delay after each short-lived stream up to the maximum', () => {
    jest.spyOn(Math, 'random').mockReturnValue(1);

    expect(getEventStreamRecreationDelayInMs(1)).toBe(1_000);
    expect(getEventStreamRecreationDelayInMs(2)).toBe(2_000);
    expect(getEventStreamRecreationDelayInMs(3)).toBe(4_000);
    expect(getEventStreamRecreationDelayInMs(1_000)).toBe(
      SSE_CONNECTION_RETRY_MAX_WAIT_TIME_IN_MS,
    );
  });

  it('should spread clients over the second half of the delay', () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);

    expect(getEventStreamRecreationDelayInMs(3)).toBe(2_000);
  });
});
