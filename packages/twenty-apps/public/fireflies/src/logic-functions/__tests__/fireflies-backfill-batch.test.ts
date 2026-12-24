import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { FIREFLIES_BACKFILL_MAX_REQUEUE_ATTEMPTS } from 'src/logic-functions/constants/fireflies-backfill-max-requeue-attempts.constant';
import {
  answerTwentyQueries,
  serveFirefliesApi,
  setUpImportMissingFirefliesCallsTest,
} from 'src/logic-functions/flows/__tests__/import-missing-fireflies-calls.test-support';
import firefliesBackfillBatchLogicFunction from 'src/logic-functions/fireflies-backfill-batch';
import { FIREFLIES_BACKFILL_BATCH_SIZE } from 'src/logic-functions/constants/fireflies-backfill-batch-size.constant';
import { computeCallRecordingIdForFirefliesMeeting } from 'src/logic-functions/utils/compute-call-recording-id-for-fireflies-meeting';
import { LOGIC_FUNCTION_EXECUTION_CONTEXT } from 'src/logic-functions/__tests__/logic-function-execution-context.test-support';

const queryMock = vi.hoisted(() => vi.fn());
const mutationMock = vi.hoisted(() => vi.fn());
const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = queryMock;
    mutation = mutationMock;
  },
}));

const fetchMock = vi.fn();

describe('firefliesBackfillBatchLogicFunction', () => {
  beforeEach(() => {
    setUpImportMissingFirefliesCallsTest({
      fetchMock,
      queryMock,
      mutationMock,
    });
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
    vi.stubEnv('FIREFLIES_API_KEY', 'fireflies-api-key');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('is configured as an enqueue-only batch importer', () => {
    expect(firefliesBackfillBatchLogicFunction.config).toEqual(
      expect.objectContaining({
        name: 'fireflies-backfill-batch',
        timeoutSeconds: 900,
      }),
    );
    expect(firefliesBackfillBatchLogicFunction.config).not.toHaveProperty(
      'httpRouteTriggerSettings',
    );
    expect(firefliesBackfillBatchLogicFunction.config).not.toHaveProperty(
      'cronTriggerSettings',
    );
  });

  it('imports the calls listed in the raw job payload', async () => {
    serveFirefliesApi([], fetchMock);
    vi.useFakeTimers();

    const resultPromise = firefliesBackfillBatchLogicFunction.config.handler(
      {
        transcriptIds: ['call-1', 'call-2'],
      },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    await vi.runAllTimersAsync();

    const result = await resultPromise;

    expect(result).toEqual({
      status: 'completed',
      importedCallCount: 2,
      erroredCallCount: 0,
      skippedCallCount: 0,
    });
    expect(mutationMock).toHaveBeenCalledTimes(2);
    expect(
      mutationMock.mock.calls.map(
        ([mutation]) =>
          mutation.createCallRecording.__args.data.externalRecordingId,
      ),
    ).toEqual(['call-1', 'call-2']);
  });

  it('skips already synced calls without calling Fireflies', async () => {
    serveFirefliesApi([], fetchMock);
    answerTwentyQueries({
      queryMock,
      callRecordings: [
        {
          id: computeCallRecordingIdForFirefliesMeeting('call-1'),
          transcript: [{ text: 'already imported' }],
          summary: { markdown: 'Already imported' },
        },
      ],
    });

    const result = await firefliesBackfillBatchLogicFunction.config.handler(
      {
        transcriptIds: ['call-1'],
      },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual(
      expect.objectContaining({ status: 'completed', skippedCallCount: 1 }),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requeues the remaining calls after the Fireflies wait time', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    fetchMock.mockImplementation(
      async () =>
        new Response('rate limited', {
          status: 429,
          headers: { 'Retry-After': '3600' },
        }),
    );

    const result = await firefliesBackfillBatchLogicFunction.config.handler(
      { transcriptIds: ['call-1', 'call-2'] },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(result).toEqual(expect.objectContaining({ status: 'rate-limited' }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [
        {
          payload: {
            transcriptIds: ['call-1', 'call-2'],
            requeueAttempt: 1,
            isWaitingForRateLimit: true,
          },
        },
      ],
      retryLimit: 2,
      delayMs: 3_600_000,
    });
  });

  it('goes back through the limiter after waiting, without calling Fireflies', async () => {
    await firefliesBackfillBatchLogicFunction.config.handler(
      {
        transcriptIds: ['call-1'],
        requeueAttempt: 1,
        isWaitingForRateLimit: true,
      },
      LOGIC_FUNCTION_EXECUTION_CONTEXT,
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        FIREFLIES_BACKFILL_BATCH_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload: { transcriptIds: ['call-1'], requeueAttempt: 1 } }],
      retryLimit: 2,
      limiter: { max: 1, durationMs: 60_000 },
    });
  });

  it('stops requeueing a batch that never gets past the rate limit', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    fetchMock.mockImplementation(
      async () => new Response('rate limited', { status: 429 }),
    );

    await expect(
      firefliesBackfillBatchLogicFunction.config.handler(
        {
          transcriptIds: ['call-1'],
          requeueAttempt: FIREFLIES_BACKFILL_MAX_REQUEUE_ATTEMPTS,
        },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toThrow('still rate limited');
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('asks the queue to retry when Fireflies is unavailable', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    fetchMock.mockImplementation(
      async () => new Response('unavailable', { status: 503 }),
    );

    await expect(
      firefliesBackfillBatchLogicFunction.config.handler(
        { transcriptIds: ['call-1'] },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('throws on an invalid job payload', async () => {
    await expect(
      firefliesBackfillBatchLogicFunction.config.handler(
        { transcriptIds: [] },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toThrow('requires 1 to 20 non-empty transcript ids');
  });

  it('throws when a job payload exceeds the configured batch size', async () => {
    await expect(
      firefliesBackfillBatchLogicFunction.config.handler(
        {
          transcriptIds: Array.from(
            { length: FIREFLIES_BACKFILL_BATCH_SIZE + 1 },
            (_, transcriptIndex) => `call-${transcriptIndex}`,
          ),
        },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toThrow('requires 1 to 20 non-empty transcript ids');
  });

  it('throws when the Fireflies api key is missing', async () => {
    vi.stubEnv('FIREFLIES_API_KEY', '');

    await expect(
      firefliesBackfillBatchLogicFunction.config.handler(
        {
          transcriptIds: ['call-1'],
        },
        LOGIC_FUNCTION_EXECUTION_CONTEXT,
      ),
    ).rejects.toThrow('Fireflies is not configured');
  });
});
