import { createHmac } from 'node:crypto';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { alloWebhookHandler } from 'src/logic-functions/handlers/allo-webhook-handler';
import { syncAlloCallOrThrow } from 'src/logic-functions/utils/sync-allo-call-or-throw.util';

vi.mock('src/logic-functions/utils/sync-allo-call-or-throw.util', () => ({
  syncAlloCallOrThrow: vi.fn().mockResolvedValue({
    outcome: 'CREATED',
    createdParticipantCount: 2,
    createdTargetCount: 1,
  }),
}));

const SIGNING_KEY = Buffer.from('allo-test-signing-key');
const SIGNING_SECRET = `whsec_${SIGNING_KEY.toString('base64')}`;
const RECEIVED_AT = 1_765_270_800_000;
const WEBHOOK_TIMESTAMP = String(RECEIVED_AT / 1000);
const WEBHOOK_ID = 'msg_1';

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

const handle = ({
  rawBody = CALL_COMPLETED_BODY,
  signature = sign({ rawBody }),
  signingSecret = SIGNING_SECRET,
  applicationId = 'application-1',
}: {
  rawBody?: string;
  signature?: string;
  signingSecret?: string;
  applicationId?: string;
} = {}) =>
  alloWebhookHandler({
    routePayload: {
      rawBody,
      headers: {
        'webhook-id': WEBHOOK_ID,
        'webhook-timestamp': WEBHOOK_TIMESTAMP,
        'webhook-signature': signature,
      },
    },
    receivedAt: RECEIVED_AT,
    signingSecret,
    applicationId,
    coreApiClient: { query: vi.fn(), mutation: vi.fn() },
  });

describe('alloWebhookHandler', () => {
  beforeEach(() => {
    vi.mocked(syncAlloCallOrThrow).mockClear();
  });

  it('should sync a signed call.completed event', async () => {
    await expect(handle()).resolves.toEqual({
      success: true,
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 1,
    });
    expect(syncAlloCallOrThrow).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        applicationId: 'application-1',
        call: expect.objectContaining({
          id: 'cll_1',
          toNumber: '+33112345678',
        }),
      }),
    );
  });

  it('should reject a delivery signed with another secret', async () => {
    const response = await handle({
      signature: sign({
        rawBody: CALL_COMPLETED_BODY,
        key: Buffer.from('another-key'),
      }),
    });

    expect(response).toMatchObject({ status: 401 });
    expect(syncAlloCallOrThrow).not.toHaveBeenCalled();
  });

  it('should ask Allo to retry while the secret is not set', async () => {
    await expect(handle({ signingSecret: '' })).resolves.toMatchObject({
      status: 503,
    });
  });

  it('should fail loudly when the runtime gives no application id', async () => {
    await expect(handle({ applicationId: '' })).rejects.toThrow(
      'APPLICATION_ID',
    );
    expect(syncAlloCallOrThrow).not.toHaveBeenCalled();
  });

  it('should skip topics other than call.completed', async () => {
    const rawBody = JSON.stringify({
      topic: 'tag.added',
      data: { call_id: 'cll_1', tag_key: 'urgent' },
    });

    await expect(handle({ rawBody })).resolves.toEqual({
      skipped: true,
      topic: 'tag.added',
    });
    expect(syncAlloCallOrThrow).not.toHaveBeenCalled();
  });

  it('should refuse a call.completed event without a call id', async () => {
    const rawBody = JSON.stringify({ topic: 'call.completed', data: {} });

    await expect(handle({ rawBody })).resolves.toMatchObject({ status: 400 });
  });
});
