import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { firefliesWebhookHandler } from 'src/logic-functions/handlers/fireflies-webhook-handler';

const enqueueJobsMock = vi.hoisted(() => vi.fn());

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  enqueueJobs: enqueueJobsMock,
}));

describe('firefliesWebhookHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('FIREFLIES_API_KEY', 'fireflies-api-key');
    enqueueJobsMock.mockResolvedValue({ enqueued: true });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    { eventType: 'meeting.transcribed', field: 'transcript' },
    { eventType: 'meeting.summarized', field: 'summary' },
  ])('enqueues a $field sync for $eventType', async ({ eventType, field }) => {
    expect(
      await firefliesWebhookHandler({ meetingId: 'call-1', eventType }),
    ).toEqual({ action: 'enqueued', field, meetingId: 'call-1' });
    expect(enqueueJobsMock).toHaveBeenCalledWith({
      logicFunctionUniversalIdentifier:
        FIREFLIES_SYNC_WEBHOOK_EVENT_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      jobs: [{ payload: { meetingId: 'call-1', field } }],
      retryLimit: 2,
    });
  });

  it('skips an unsupported event', async () => {
    expect(
      await firefliesWebhookHandler({
        meetingId: 'call-1',
        eventType: 'meeting.deleted',
      }),
    ).toEqual(expect.objectContaining({ skipped: true }));
    expect(enqueueJobsMock).not.toHaveBeenCalled();
  });

  it('fails when the queue refuses the event so Fireflies redelivers it', async () => {
    enqueueJobsMock.mockResolvedValue({ enqueued: false });

    await expect(
      firefliesWebhookHandler({
        meetingId: 'call-1',
        eventType: 'meeting.transcribed',
      }),
    ).rejects.toThrow('Failed to enqueue');
  });
});
