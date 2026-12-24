import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CALL_RECORDING_STATUS } from 'src/logic-functions/constants/call-recording-status.constant';
import {
  answerTwentyQueries,
  buildGraphqlResponse,
  serveFirefliesApi,
} from 'src/logic-functions/flows/__tests__/import-missing-fireflies-calls.test-support';
import { firefliesWebhookHandler } from 'src/logic-functions/handlers/fireflies-webhook-handler';
import { computeCallRecordingIdForFirefliesMeeting } from 'src/logic-functions/utils/compute-call-recording-id-for-fireflies-meeting';

const queryMock = vi.hoisted(() => vi.fn());
const mutationMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = queryMock;
    mutation = mutationMock;
  },
}));

describe('firefliesWebhookHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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

    const result = await firefliesWebhookHandler({
      meetingId: 'deleted-call',
      eventType: 'meeting.transcribed',
    });

    expect(result).toEqual(expect.objectContaining({ skipped: true }));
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

    await firefliesWebhookHandler({
      meetingId: 'summary-first-call',
      eventType: 'meeting.summarized',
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

  it.each([429, 503])(
    'throws on a Fireflies HTTP %i so Fireflies redelivers the event',
    async (status) => {
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockImplementation(async () => new Response('failed', { status })),
      );

      await expect(
        firefliesWebhookHandler({
          meetingId: 'call-1',
          eventType: 'meeting.transcribed',
        }),
      ).rejects.toThrow(`HTTP ${status}`);
    },
  );

  it('throws when Twenty refuses the write so Fireflies redelivers the event', async () => {
    const fetchMock = vi.fn();

    serveFirefliesApi([], fetchMock);
    vi.stubGlobal('fetch', fetchMock);
    mutationMock.mockRejectedValue(new Error('rate limited'));

    await expect(
      firefliesWebhookHandler({
        meetingId: 'call-1',
        eventType: 'meeting.transcribed',
      }),
    ).rejects.toThrow('rate limited');
  });

  it('acknowledges a permanent Fireflies failure', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('forbidden', { status: 403 })),
    );

    expect(
      await firefliesWebhookHandler({
        meetingId: 'call-1',
        eventType: 'meeting.transcribed',
      }),
    ).toEqual(expect.objectContaining({ error: expect.any(String) }));
  });
});
