import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloSyncCallFailureHandler } from 'src/logic-functions/handlers/allo-sync-call-failure-handler';
import { createFakeEnqueueJobs } from 'src/logic-functions/handlers/__tests__/create-fake-enqueue-jobs';
import { type AlloSyncCallPayload } from 'src/logic-functions/types/allo-sync-call-payload.type';

const CONNECTION_ID = 'c0a9a7a4-4f9e-4f43-9d6c-0b6f3d1d2e11';

const buildPayload = (delayedAttemptCount: number): AlloSyncCallPayload => ({
  connectedAccountId: CONNECTION_ID,
  call: {
    id: 'cll_1',
    startDate: '2026-12-09T09:00:00.000Z',
    type: 'OUTBOUND',
    result: 'ANSWERED',
    fromNumber: '+33112345678',
    fromName: 'Acme',
    toNumber: '+33612345678',
    toName: 'Marie Dupont',
    lengthInMinutes: 2,
    userEmail: 'john@acme.com',
  },
  delayedAttemptCount,
});

const RETRIES_EXHAUSTED = {
  type: 'RetryableLogicFunctionError',
  message: '[allo] syncing the call failed: person +33612345678 Marie Dupont',
};
const TIMED_OUT = { type: 'TimeoutError', message: 'Task timed out' };
const FAILED_JOB_ID = '5b0e7f1c-8d2a-4c63-9f4e-1a2b3c4d5e6f';
const RETRIES_LEFT = { retryCount: 0, maxRetries: 3 };
const RETRIES_USED = { retryCount: 3, maxRetries: 3 };

const handleFailure = ({
  payload = buildPayload(0),
  error = RETRIES_EXHAUSTED,
  jobId = FAILED_JOB_ID,
  retry = RETRIES_LEFT,
  fakeQueue = createFakeEnqueueJobs(),
}: {
  payload?: unknown;
  error?: { type: string; message: string };
  jobId?: string;
  retry?: { retryCount: number; maxRetries: number };
  fakeQueue?: ReturnType<typeof createFakeEnqueueJobs>;
} = {}) =>
  alloSyncCallFailureHandler({
    failure: { payload, error, job: { id: jobId, attemptsMade: 4 } },
    retry,
    enqueueJobs: fakeQueue.enqueueJobs,
  });

const expectNoCallContentLogged = () => {
  vi.mocked(console.error).mock.calls.forEach(([message]) =>
    expect(message).not.toMatch(/\+33|Marie|Acme|john@acme\.com/),
  );
};

describe('alloSyncCallFailureHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    { name: 'retries used up', error: RETRIES_EXHAUSTED },
    { name: 'a timeout', error: TIMED_OUT },
  ])('should schedule a delayed attempt after $name', async ({ error }) => {
    const fakeQueue = createFakeEnqueueJobs();

    await expect(handleFailure({ error, fakeQueue })).resolves.toEqual({
      scheduled: true,
      delayedAttemptCount: 1,
      delayMs: 60_000,
    });
    expect(fakeQueue.queuedJobs).toEqual([
      {
        logicFunctionUniversalIdentifier:
          ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        jobId: `${FAILED_JOB_ID}.retry`,
        payload: buildPayload(1),
        delayMs: 60_000,
      },
    ]);
  });

  it.each([
    { delayedAttemptCount: 0, delayMs: 60_000 },
    { delayedAttemptCount: 1, delayMs: 600_000 },
    { delayedAttemptCount: 2, delayMs: 3_600_000 },
    { delayedAttemptCount: 3, delayMs: 21_600_000 },
    { delayedAttemptCount: 4, delayMs: 86_400_000 },
  ])(
    'should wait $delayMs ms after delayed attempt $delayedAttemptCount',
    async ({ delayedAttemptCount, delayMs }) => {
      const fakeQueue = createFakeEnqueueJobs();

      await handleFailure({
        payload: buildPayload(delayedAttemptCount),
        fakeQueue,
      });

      expect(fakeQueue.queuedJobs).toEqual([
        expect.objectContaining({
          delayMs,
          payload: buildPayload(delayedAttemptCount + 1),
        }),
      ]);
    },
  );

  it('should queue one attempt when the queue runs it twice for the same failure', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    await handleFailure({ fakeQueue });
    await handleFailure({ fakeQueue });

    expect(fakeQueue.enqueueJobs).toHaveBeenCalledTimes(2);
    expect(fakeQueue.queuedJobs).toHaveLength(1);
  });

  it('should give up after the last delayed attempt', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(
      handleFailure({ payload: buildPayload(5), fakeQueue }),
    ).resolves.toEqual({ scheduled: false });
    expect(fakeQueue.queuedJobs).toEqual([]);
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(
        `Allo call cll_1 of Allo connection ${CONNECTION_ID}`,
      ),
    );
    expectNoCallContentLogged();
  });

  it('should ask for a retry when Twenty refuses to queue another attempt and retries are left', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    vi.spyOn(console, 'error').mockImplementation(() => {});
    fakeQueue.enqueueJobs.mockRejectedValueOnce(
      new Error('JOB_QUEUE_MEMORY_LIMIT_REACHED'),
    );

    await expect(handleFailure({ fakeQueue })).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(console.error).not.toHaveBeenCalled();
  });

  it('should give up when Twenty refuses to queue another attempt and retries are used up', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    vi.spyOn(console, 'error').mockImplementation(() => {});
    fakeQueue.enqueueJobs.mockRejectedValueOnce(
      new Error(
        'Job memory limit reached on queue logic-function-queue: 900 bytes requested, 0 bytes available',
      ),
    );

    await expect(
      handleFailure({ fakeQueue, retry: RETRIES_USED }),
    ).resolves.toEqual({ scheduled: false });
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('Job memory limit reached'),
    );
    expectNoCallContentLogged();
  });

  it('should not let an earlier chain of the same call swallow a new attempt', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    await handleFailure({ fakeQueue, jobId: 'earlier-delivery-job' });
    await handleFailure({ fakeQueue, jobId: 'later-delivery-job' });

    expect(fakeQueue.queuedJobs.map(({ jobId }) => jobId)).toEqual([
      'earlier-delivery-job.retry',
      'later-delivery-job.retry',
    ]);
  });

  it.each([
    { name: 'no payload', payload: null },
    { name: 'no call', payload: { ...buildPayload(0), call: null } },
    {
      name: 'no connection',
      payload: { ...buildPayload(0), connectedAccountId: '' },
    },
    { name: 'a fractional attempt', payload: buildPayload(1.5) },
    { name: 'a negative attempt', payload: buildPayload(-1) },
    { name: 'no failed job id', payload: buildPayload(0), jobId: '' },
  ])('should give up on a failure with $name', async ({ payload, jobId }) => {
    const fakeQueue = createFakeEnqueueJobs();

    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(handleFailure({ payload, jobId, fakeQueue })).resolves.toEqual(
      {
        scheduled: false,
      },
    );
    expect(fakeQueue.queuedJobs).toEqual([]);
    expect(console.error).toHaveBeenCalledOnce();
    expectNoCallContentLogged();
  });
});
