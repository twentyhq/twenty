import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { act, renderHook } from '@testing-library/react';

import { SSE_CLIENT_RECONNECTED_EVENT_NAME } from '@/sse-db-event/constants/SseClientReconnectedEventName';
import { SSE_RESYNC_DEBOUNCE_TIME_IN_MS } from '@/sse-db-event/constants/SseResyncDebounceTimeInMs';
import { useListenToEventsForQuery } from '@/sse-db-event/hooks/useListenToEventsForQuery';

const mockCaptureException = jest.fn();

jest.mock('@/error-handler/utils/sentryReporter', () => ({
  captureException: (error: Error) => mockCaptureException(error),
}));

const reconnectWithFailingResync = async (error: Error) => {
  renderHook(() =>
    useListenToEventsForQuery({
      queryId: 'record-table',
      operationSignature: { objectNameSingular: 'company', variables: {} },
      onSseReconnected: () => Promise.reject(error),
    }),
  );

  await act(async () => {
    window.dispatchEvent(new CustomEvent(SSE_CLIENT_RECONNECTED_EVENT_NAME));
    await jest.advanceTimersByTimeAsync(SSE_RESYNC_DEBOUNCE_TIME_IN_MS);
  });
};

describe('useListenToEventsForQuery', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockCaptureException.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should report a failed resync', async () => {
    const error = new TypeError('Failed to fetch');

    await reconnectWithFailingResync(error);

    expect(mockCaptureException).toHaveBeenCalledWith(
      expect.objectContaining({ cause: error }),
    );
  });

  it('should leave GraphQL errors to the Apollo error link', async () => {
    await reconnectWithFailingResync(
      new CombinedGraphQLErrors({
        data: null,
        errors: [{ message: 'Not found' }],
      }),
    );

    expect(mockCaptureException).not.toHaveBeenCalled();
  });
});
