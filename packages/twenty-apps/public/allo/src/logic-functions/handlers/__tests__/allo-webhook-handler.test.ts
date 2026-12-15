import { createHmac } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { buildRoutePayload } from 'src/logic-functions/handlers/__tests__/build-route-payload';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  kvDelete: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  kv: { get: mocks.kvGet, set: mocks.kvSet, delete: mocks.kvDelete },
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { alloWebhookHandler } =
  await import('src/logic-functions/handlers/allo-webhook-handler');

const SIGNING_KEY = Buffer.from('allo-test-signing-key');
const SIGNING_SECRET = `whsec_${SIGNING_KEY.toString('base64')}`;
const SIGNED_AT = 1_765_270_800_000;
const WEBHOOK_TIMESTAMP = String(SIGNED_AT / 1000);
const WEBHOOK_ID = 'msg_1';
const CONNECTION_ID = 'c0a9a7a4-4f9e-4f43-9d6c-0b6f3d1d2e11';
const ONE_HOUR_MILLISECONDS = 3_600_000;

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

const ANSWER_KEY =
  'allo-call-answer:INBOUND:33612345678:33112345678:2026-12-09T09:00:00.000Z';

const CALL_ANSWERED_BODY = JSON.stringify({
  topic: 'call.answered',
  data: {
    from_number: '+33612345678',
    to_number: '+33112345678',
    direction: 'INBOUND',
    started_at: '2026-12-09T09:00:00.000Z',
    answered_at: '2026-12-09T09:00:08.000Z',
  },
});

const REGISTRATION: AlloWebhookRegistration = {
  webhookId: 'ep_1',
  signingSecret: SIGNING_SECRET,
};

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

const buildDelivery = ({
  rawBody = CALL_COMPLETED_BODY,
  signature = sign({ rawBody }),
  queryStringParameters = { connectionId: CONNECTION_ID },
  receivedAt = SIGNED_AT,
}: {
  rawBody?: string;
  signature?: string;
  queryStringParameters?: Record<string, string>;
  receivedAt?: number;
} = {}): Parameters<typeof alloWebhookHandler>[0] => ({
  ...buildRoutePayload({
    queryStringParameters,
    headers: {
      'webhook-id': WEBHOOK_ID,
      'webhook-timestamp': WEBHOOK_TIMESTAMP,
      'webhook-signature': signature,
    },
    rawBody,
  }),
  receivedAt,
});

const INVALID_SIGNATURE = {
  success: false,
  error: 'Invalid Allo webhook signature',
};
const NO_STORED_WEBHOOK = {
  success: false,
  error: 'No webhook is stored for this Allo connection',
};

const twenty = { fake: createFakeTwenty() };
const storedValues = new Map<string, unknown>();

describe('alloWebhookHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubEnv('APPLICATION_ID', 'application-1');
    storedValues.clear();
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === `allo-webhook:${CONNECTION_ID}`
        ? REGISTRATION
        : (storedValues.get(key) ?? null),
    );
    mocks.kvSet.mockImplementation(async (key: string, value: unknown) => {
      storedValues.set(key, value);
    });
    mocks.kvDelete.mockImplementation(async (key: string) =>
      storedValues.delete(key),
    );
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({
      collection: 'workspaceMembers',
      records: [{ id: 'member-john', userEmail: 'john@acme.com' }],
    });
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should save a signed call.completed event as a Call', async () => {
    await expect(alloWebhookHandler(buildDelivery())).resolves.toEqual({
      success: true,
      callId: 'cll_1',
      outcome: 'CREATED',
      createdParticipantCount: 2,
      createdTargetCount: 0,
    });
    expect(twenty.fake.list('calls')).toEqual([
      expect.objectContaining({
        title: 'Call with Marie Dupont',
        externalId: 'cll_1',
        applicationId: 'application-1',
      }),
    ]);
    expect(twenty.fake.list('callParticipants')).toContainEqual(
      expect.objectContaining({ role: 'TO', workspaceMemberId: 'member-john' }),
    );
  });

  it.each([
    {
      name: 'five minutes after it was signed',
      offsetSeconds: 300,
      expected: { success: true },
    },
    {
      name: 'more than five minutes after it was signed',
      offsetSeconds: 301,
      expected: INVALID_SIGNATURE,
    },
    {
      name: 'more than five minutes before it was signed',
      offsetSeconds: -301,
      expected: INVALID_SIGNATURE,
    },
  ])(
    'should judge a delivery that arrived $name',
    async ({ offsetSeconds, expected }) => {
      await expect(
        alloWebhookHandler(
          buildDelivery({ receivedAt: SIGNED_AT + offsetSeconds * 1000 }),
        ),
      ).resolves.toMatchObject(expected);
    },
  );

  it('should refuse a delivery that carries no arrival time', async () => {
    await expect(
      alloWebhookHandler(buildDelivery({ receivedAt: Number.NaN })),
    ).resolves.toEqual(INVALID_SIGNATURE);
  });

  it('should save a call whose job runs long after the delivery arrived', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(SIGNED_AT + ONE_HOUR_MILLISECONDS);

    await expect(alloWebhookHandler(buildDelivery())).resolves.toMatchObject({
      success: true,
      callId: 'cll_1',
    });
  });

  it('should refuse a delivery signed with another secret', async () => {
    await expect(
      alloWebhookHandler(
        buildDelivery({
          signature: sign({
            rawBody: CALL_COMPLETED_BODY,
            key: Buffer.from('another-key'),
          }),
        }),
      ),
    ).resolves.toEqual(INVALID_SIGNATURE);
    expect(twenty.fake.list('calls')).toEqual([]);
    expect(console.warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(INVALID_SIGNATURE.error),
      { connectedAccountId: CONNECTION_ID, webhookId: WEBHOOK_ID },
    );
  });

  it('should refuse a delivery that names no connection', async () => {
    await expect(
      alloWebhookHandler(buildDelivery({ queryStringParameters: {} })),
    ).resolves.toEqual(NO_STORED_WEBHOOK);
  });

  it('should refuse a delivery for a connection with no registration', async () => {
    mocks.kvGet.mockResolvedValue(null);

    await expect(alloWebhookHandler(buildDelivery())).resolves.toEqual(
      NO_STORED_WEBHOOK,
    );
    expect(twenty.fake.list('calls')).toEqual([]);
  });

  it('should refuse a call.completed event without a call id', async () => {
    const rawBody = JSON.stringify({ topic: 'call.completed', data: {} });

    await expect(
      alloWebhookHandler(buildDelivery({ rawBody })),
    ).resolves.toEqual({ success: false, error: 'Invalid Allo webhook event' });
  });

  it('should acknowledge topics other than call.completed without writing', async () => {
    const rawBody = JSON.stringify({
      topic: 'tag.added',
      data: { call_id: 'cll_1', tag_key: 'urgent' },
    });

    await expect(
      alloWebhookHandler(buildDelivery({ rawBody })),
    ).resolves.toEqual({ success: true, skipped: true, topic: 'tag.added' });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  describe('answered calls', () => {
    it('should set the answer time on a call that arrives after it', async () => {
      await expect(
        alloWebhookHandler(buildDelivery({ rawBody: CALL_ANSWERED_BODY })),
      ).resolves.toEqual({ success: true, answerOutcome: 'STORED' });

      await alloWebhookHandler(buildDelivery());

      expect(twenty.fake.list('calls')).toEqual([
        expect.objectContaining({ answeredAt: '2026-12-09T09:00:08.000Z' }),
      ]);
      expect(storedValues.has(ANSWER_KEY)).toBe(false);
    });

    it('should keep the answer time when Allo delivers the call again', async () => {
      await alloWebhookHandler(buildDelivery({ rawBody: CALL_ANSWERED_BODY }));
      await alloWebhookHandler(buildDelivery());
      await alloWebhookHandler(buildDelivery());

      expect(twenty.fake.list('calls')).toEqual([
        expect.objectContaining({ answeredAt: '2026-12-09T09:00:08.000Z' }),
      ]);
    });

    it('should refuse a call.answered event without an answer time', async () => {
      const rawBody = JSON.stringify({
        topic: 'call.answered',
        data: { started_at: '2026-12-09T09:00:00.000Z' },
      });

      await expect(
        alloWebhookHandler(buildDelivery({ rawBody })),
      ).resolves.toEqual({
        success: false,
        error: 'Invalid Allo webhook event',
      });
    });
  });

  it.each([
    {
      name: 'Twenty cannot save the call',
      breakDependency: () => twenty.fake.breakWith(new Error('server down')),
      expectedMessage: `call.completed for call cll_1 of Allo connection ${CONNECTION_ID} failed: server down`,
    },
    {
      name: 'the registration cannot be read',
      breakDependency: () =>
        mocks.kvGet.mockRejectedValue(new Error('kv.get() failed: HTTP 503')),
      expectedMessage: 'kv.get() failed: HTTP 503',
    },
  ])(
    'should ask Twenty to retry when $name',
    async ({ breakDependency, expectedMessage }) => {
      breakDependency();

      const error = await alloWebhookHandler(buildDelivery()).catch(
        (thrown: unknown) => thrown,
      );

      expect(error).toBeInstanceOf(RetryableLogicFunctionError);
      expect(error).toHaveProperty(
        'message',
        expect.stringContaining(expectedMessage),
      );
    },
  );
});
