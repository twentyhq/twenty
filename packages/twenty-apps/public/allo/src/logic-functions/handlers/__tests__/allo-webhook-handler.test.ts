import { createHmac } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';
import { createFakeEnqueueJobs } from 'src/logic-functions/handlers/__tests__/create-fake-enqueue-jobs';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';

const SIGNING_KEY = Buffer.from('allo-test-signing-key');
const SIGNING_SECRET = `whsec_${SIGNING_KEY.toString('base64')}`;
const RECEIVED_AT = 1_765_270_800_000;
const WEBHOOK_TIMESTAMP = String(RECEIVED_AT / 1000);
const WEBHOOK_ID = 'msg_1';
const CONNECTION_ID = 'c0a9a7a4-4f9e-4f43-9d6c-0b6f3d1d2e11';

const CALL_COMPLETED_BODY = JSON.stringify({
  topic: 'call.completed',
  version: '2.0',
  timestamp: '2026-12-09T09:05:30.000Z',
  data: {
    id: 'cll_1',
    start_date: '2026-12-09T09:00:00.000Z',
    from_number: '+33612345678',
    from_name: 'Marie Dupont',
    to: '+33112345678',
    to_name: 'Acme',
    length_in_minutes: 5.5,
    type: 'INBOUND',
    result: 'ANSWERED',
    user_email: 'john@acme.com',
  },
});

const sign = ({
  rawBody,
  key = SIGNING_KEY,
}: {
  rawBody: string;
  key?: Buffer;
}) =>
  `v1,${createHmac('sha256', key)
    .update(`${WEBHOOK_ID}.${WEBHOOK_TIMESTAMP}.${rawBody}`)
    .digest('base64')}`;

const ACTIVE_REGISTRATION: AlloWebhookRegistration = {
  webhookId: 'ep_1',
  signingSecret: SIGNING_SECRET,
};

const handle = ({
  rawBody = CALL_COMPLETED_BODY,
  signature = sign({ rawBody }),
  queryStringParameters = { connectionId: CONNECTION_ID },
  registration = ACTIVE_REGISTRATION,
  receivedAt = RECEIVED_AT,
  fakeQueue = createFakeEnqueueJobs(),
  readRegistration = async (key: string): Promise<unknown> =>
    key === `allo-webhook:${CONNECTION_ID}` ? registration : null,
}: {
  rawBody?: string;
  signature?: string;
  queryStringParameters?: Record<string, string | undefined>;
  registration?: AlloWebhookRegistration | null;
  receivedAt?: number;
  fakeQueue?: ReturnType<typeof createFakeEnqueueJobs>;
  readRegistration?: (key: string) => Promise<unknown>;
} = {}) =>
  alloWebhookHandler({
    routePayload: {
      rawBody,
      headers: {
        'webhook-id': WEBHOOK_ID,
        'webhook-timestamp': WEBHOOK_TIMESTAMP,
        'webhook-signature': signature,
      },
      queryStringParameters,
    },
    receivedAt,
    keyValueStore: { get: vi.fn(readRegistration) },
    enqueueJobs: fakeQueue.enqueueJobs,
  });

describe('alloWebhookHandler', () => {
  it('should queue the parsed call of a signed call.completed event', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    await expect(handle({ fakeQueue })).resolves.toEqual({
      success: true,
      queued: true,
      callId: 'cll_1',
    });
    expect(fakeQueue.queuedJobs).toEqual([
      {
        logicFunctionUniversalIdentifier:
          ALLO_SYNC_CALL_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        jobId: expect.any(String),
        delayMs: 0,
        payload: {
          connectedAccountId: CONNECTION_ID,
          call: expect.objectContaining({
            id: 'cll_1',
            toNumber: '+33112345678',
          }),
          delayedAttemptCount: 0,
        },
      },
    ]);
  });

  it('should refuse a delivery signed with another secret', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    await expect(
      handle({
        fakeQueue,
        signature: sign({
          rawBody: CALL_COMPLETED_BODY,
          key: Buffer.from('another-key'),
        }),
      }),
    ).resolves.toMatchObject({ status: 401 });
    expect(fakeQueue.queuedJobs).toEqual([]);
  });

  it('should refuse a delivery handled more than 5 minutes after Allo signed it', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    await expect(
      handle({ fakeQueue, receivedAt: RECEIVED_AT + 10 * 60 * 1000 }),
    ).resolves.toMatchObject({ status: 401 });
    expect(fakeQueue.queuedJobs).toEqual([]);
  });

  it('should refuse a delivery that names no connection', async () => {
    await expect(handle({ queryStringParameters: {} })).resolves.toMatchObject({
      status: 410,
    });
  });

  it('should refuse a delivery for a connection with no registration', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    await expect(
      handle({ fakeQueue, registration: null }),
    ).resolves.toMatchObject({ status: 410 });
    expect(fakeQueue.queuedJobs).toEqual([]);
  });

  it('should answer topics other than call.completed without queuing anything', async () => {
    const fakeQueue = createFakeEnqueueJobs();
    const rawBody = JSON.stringify({
      topic: 'tag.added',
      data: { call_id: 'cll_1', tag_key: 'urgent' },
    });

    await expect(handle({ fakeQueue, rawBody })).resolves.toEqual({
      success: true,
      skipped: true,
      topic: 'tag.added',
    });
    expect(fakeQueue.queuedJobs).toEqual([]);
  });

  it('should refuse a call.completed event without a call id', async () => {
    const rawBody = JSON.stringify({ topic: 'call.completed', data: {} });

    await expect(handle({ rawBody })).resolves.toMatchObject({ status: 400 });
  });

  it('should answer non-2xx so Allo redelivers when Twenty refuses the job', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    vi.spyOn(console, 'error').mockImplementation(() => {});
    fakeQueue.enqueueJobs.mockRejectedValueOnce(
      new Error(
        'Not enough queue memory for this application (JOB_QUEUE_MEMORY_LIMIT_REACHED)',
      ),
    );

    await expect(handle({ fakeQueue })).resolves.toMatchObject({
      status: 503,
    });
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining(`cll_1 of Allo connection ${CONNECTION_ID}`),
    );
    expect(console.error).not.toHaveBeenCalledWith(
      expect.stringContaining('+336'),
    );
  });

  it('should fail the request so Allo redelivers when the registration cannot be read', async () => {
    const fakeQueue = createFakeEnqueueJobs();

    await expect(
      handle({
        fakeQueue,
        readRegistration: () =>
          Promise.reject(new Error('kv.get() failed: HTTP 503')),
      }),
    ).rejects.toThrow('kv.get() failed');
    expect(fakeQueue.queuedJobs).toEqual([]);
  });
});
