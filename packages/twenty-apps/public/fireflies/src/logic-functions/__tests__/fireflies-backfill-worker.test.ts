import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_WORKER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import {
  buildListedTranscript,
  serveFirefliesApi,
} from 'src/logic-functions/flows/__tests__/import-missing-fireflies-calls.test-support';
import firefliesBackfillWorkerLogicFunction from 'src/logic-functions/fireflies-backfill-worker';
import { LOGIC_FUNCTION_EXECUTION_CONTEXT } from 'src/logic-functions/__tests__/logic-function-execution-context.test-support';

const fetchMock = vi.fn();
const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

describe('firefliesBackfillWorkerLogicFunction', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('FIREFLIES_API_KEY', 'fireflies-api-key');
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    fetchMock.mockImplementation(
      async () => new Response('invalid request', { status: 400 }),
    );
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('is configured as an enqueue-only discovery worker', () => {
    expect(firefliesBackfillWorkerLogicFunction.config).toEqual(
      expect.objectContaining({
        name: 'fireflies-backfill-worker',
        timeoutSeconds: 900,
      }),
    );
    expect(firefliesBackfillWorkerLogicFunction.config).not.toHaveProperty(
      'httpRouteTriggerSettings',
    );
    expect(firefliesBackfillWorkerLogicFunction.config).not.toHaveProperty(
      'cronTriggerSettings',
    );
  });

  it('rejects an invalid worker payload', async () => {
    await expect(
      firefliesBackfillWorkerLogicFunction.config.handler(
        { days: 0 },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toThrow('requires a valid days window');
  });

  it('lists the requested window and enqueues every transcript batch', async () => {
    const transcripts = Array.from({ length: 25 }, (_, callIndex) =>
      buildListedTranscript(
        `call-${callIndex}`,
        Date.parse('2026-06-02T10:00:00.000Z'),
      ),
    );

    serveFirefliesApi([transcripts], fetchMock);

    const result = await firefliesBackfillWorkerLogicFunction.config.handler(
      {
        days: 30,
      },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual(
      expect.objectContaining({
        outcome: 'completed',
        transcriptCount: 25,
        batchCount: 2,
        enqueuedBatchCount: 2,
      }),
    );
    expect(enqueueJobsMock).toHaveBeenCalledTimes(1);
    expect(
      enqueueJobsMock.mock.calls[0][0].jobs.map(
        ({ payload }: { payload: { transcriptIds: string[] } }) =>
          payload.transcriptIds.length,
      ),
    ).toEqual([20, 5]);

    const [, request] = fetchMock.mock.calls[0];
    const { variables } = JSON.parse(String((request as RequestInit).body)) as {
      variables: { fromDate: string; toDate: string };
    };

    expect(Date.parse(variables.toDate) - Date.parse(variables.fromDate)).toBe(
      30 * 24 * 60 * 60 * 1_000,
    );
  });

  it('fails discovery with a retryable error when enqueueing fails', async () => {
    const transcripts = Array.from({ length: 25 }, (_, callIndex) =>
      buildListedTranscript(
        `call-${callIndex}`,
        Date.parse('2026-06-02T10:00:00.000Z'),
      ),
    );

    serveFirefliesApi([transcripts], fetchMock);
    enqueueJobsMock.mockRejectedValueOnce(new Error('Network failed'));

    await expect(
      firefliesBackfillWorkerLogicFunction.config.handler(
        { days: 30 },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('requeues the same window when listing hits a long rate limit', async () => {
    vi.useFakeTimers({ now: Date.parse('2026-06-02T10:00:00.000Z') });
    fetchMock.mockImplementation(
      async () =>
        new Response('rate limited', {
          status: 429,
          headers: { 'Retry-After': '86400' },
        }),
    );

    const result = await firefliesBackfillWorkerLogicFunction.config.handler(
      { days: 30 },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual({ outcome: 'requeued' });
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        FIREFLIES_BACKFILL_WORKER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [
        {
          payload: {
            days: 30,
            requestedAtMilliseconds: Date.parse('2026-06-02T10:00:00.000Z'),
            requeueAttempt: 1,
          },
        },
      ],
      retryLimit: 2,
      delayMs: 86_400_000,
    });
  });

  it('keeps the requested window when a requeued job runs later', async () => {
    serveFirefliesApi([[]], fetchMock);

    const result = await firefliesBackfillWorkerLogicFunction.config.handler(
      {
        days: 1,
        requestedAtMilliseconds: Date.parse('2026-06-02T10:00:00.000Z'),
        requeueAttempt: 1,
      },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual(
      expect.objectContaining({
        fromDate: '2026-06-01T10:00:00.000Z',
        toDate: '2026-06-02T10:00:00.000Z',
      }),
    );
  });

  it('asks the queue to retry when Fireflies is unavailable', async () => {
    fetchMock.mockImplementation(
      async () => new Response('unavailable', { status: 503 }),
    );

    await expect(
      firefliesBackfillWorkerLogicFunction.config.handler(
        { days: 30 },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('fails discovery when Fireflies listing fails', async () => {
    await expect(
      firefliesBackfillWorkerLogicFunction.config.handler(
        { days: 30 },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toThrow('Fireflies backfill listing failed');
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('skips discovery when the Fireflies api key is missing', async () => {
    vi.stubEnv('FIREFLIES_API_KEY', '');

    const result = await firefliesBackfillWorkerLogicFunction.config.handler(
      {
        days: 30,
      },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual(
      expect.objectContaining({ outcome: 'not-configured' }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalled();
  });
});
