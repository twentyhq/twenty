import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { CALL_RECORDING_STATUS } from 'src/logic-functions/constants/call-recording-status.constant';
import {
  answerTwentyQueries,
  buildGraphqlResponse,
  serveFirefliesApi,
} from 'src/logic-functions/flows/__tests__/import-missing-fireflies-calls.test-support';
import { firefliesSyncWebhookEventHandler } from 'src/logic-functions/handlers/fireflies-sync-webhook-event-handler';
import { computeCallRecordingIdForFirefliesMeeting } from 'src/logic-functions/utils/compute-call-recording-id-for-fireflies-meeting';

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

describe('firefliesSyncWebhookEventHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
    vi.stubEnv('FIREFLIES_API_KEY', 'fireflies-api-key');
    answerTwentyQueries({ queryMock });
    mutationMock.mockResolvedValue({
      createCallRecording: { id: 'created' },
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('skips a recording that was deleted in Twenty', async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);
    answerTwentyQueries({
      queryMock,
      callRecordings: [
        {
          id: computeCallRecordingIdForFirefliesMeeting('deleted-call'),
          deletedAt: '2026-06-03T10:00:00.000Z',
        },
      ],
    });

    const result = await firefliesSyncWebhookEventHandler({
      meetingId: 'deleted-call',
      field: 'transcript',
    });

    expect(result).toEqual(expect.objectContaining({ status: 'skipped' }));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(mutationMock).not.toHaveBeenCalled();
  });

  it('keeps a summary-only webhook recording processing until its transcript arrives', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        buildGraphqlResponse({
          transcript: {
            id: 'summary-first-call',
            title: 'Summary first call',
            date: Date.parse('2026-06-02T10:00:00.000Z'),
            duration: 30,
            meeting_link: null,
            participants: ['a@example.com'],
            organizer_email: 'a@example.com',
            calendar_id: null,
            cal_id: null,
            calendar_type: null,
            meeting_info: { summary_status: 'processed' },
            summary: { overview: 'Summary arrived first' },
          },
        }),
      ),
    );

    await firefliesSyncWebhookEventHandler({
      meetingId: 'summary-first-call',
      field: 'summary',
    });

    expect(mutationMock).toHaveBeenCalledWith({
      createCallRecording: {
        __args: {
          data: expect.objectContaining({
            status: CALL_RECORDING_STATUS.PROCESSING,
            summary: expect.objectContaining({
              markdown: expect.stringContaining('Summary arrived first'),
            }),
          }),
        },
        id: true,
      },
    });
  });

  it('requeues the event after the Fireflies wait time', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('rate limited', {
          status: 429,
          headers: { 'Retry-After': '3600' },
        }),
      ),
    );

    expect(
      await firefliesSyncWebhookEventHandler({
        meetingId: 'call-1',
        field: 'transcript',
      }),
    ).toEqual({ status: 'requeued' });
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [
        {
          payload: {
            meetingId: 'call-1',
            field: 'transcript',
            requeueAttempt: 1,
          },
        },
      ],
      retryLimit: 2,
      delayMs: 3_600_000,
    });
  });

  it('stops requeueing an event that stays rate limited', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('rate limited', { status: 429 })),
    );

    await expect(
      firefliesSyncWebhookEventHandler({
        meetingId: 'call-1',
        field: 'transcript',
        requeueAttempt: 3,
      }),
    ).rejects.toThrow('still rate limiting');
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('asks the queue to retry when Fireflies is unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockImplementation(
          async () => new Response('unavailable', { status: 503 }),
        ),
    );

    await expect(
      firefliesSyncWebhookEventHandler({
        meetingId: 'call-1',
        field: 'transcript',
      }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('asks the queue to retry when the Twenty write fails', async () => {
    const fetchMock = vi.fn();

    serveFirefliesApi([], fetchMock);
    vi.stubGlobal('fetch', fetchMock);
    mutationMock.mockRejectedValue(new Error('unavailable'));

    await expect(
      firefliesSyncWebhookEventHandler({
        meetingId: 'call-1',
        field: 'transcript',
      }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('does not retry a permanent Fireflies failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('forbidden', { status: 403 })),
    );

    await expect(
      firefliesSyncWebhookEventHandler({
        meetingId: 'call-1',
        field: 'transcript',
      }),
    ).rejects.not.toBeInstanceOf(RetryableLogicFunctionError);
  });
});
