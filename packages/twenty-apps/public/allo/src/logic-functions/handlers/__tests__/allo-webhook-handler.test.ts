import { createHmac } from 'node:crypto';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type AlloWebhookRegistration } from 'src/logic-functions/types/allo-webhook-registration.type';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  kv: { get: mocks.kvGet },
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

const buildRoutePayload = ({
  rawBody = CALL_COMPLETED_BODY,
  signature = sign({ rawBody }),
  queryStringParameters = { connectionId: CONNECTION_ID },
}: {
  rawBody?: string;
  signature?: string;
  queryStringParameters?: Record<string, string>;
} = {}): Parameters<typeof alloWebhookHandler>[0] => ({
  queryStringParameters,
  headers: {
    'webhook-id': WEBHOOK_ID,
    'webhook-timestamp': WEBHOOK_TIMESTAMP,
    'webhook-signature': signature,
  },
  pathParameters: {},
  body: null,
  rawBody,
  isBase64Encoded: false,
  requestContext: { http: { method: 'POST', path: '/webhook/allo' } },
  userWorkspaceId: null,
});

const mockCallLookups = ({
  isDeleted = false,
  isExisting = false,
}: {
  isDeleted?: boolean;
  isExisting?: boolean;
} = {}) =>
  mocks.query.mockImplementation(
    async (request: {
      calls: { __args: { filter: { deletedAt?: unknown } } };
    }) => {
      const isDeletedLookup = 'deletedAt' in request.calls.__args.filter;
      const isMatching = isDeletedLookup ? isDeleted : isExisting;

      return {
        calls: { edges: isMatching ? [{ node: { id: 'call-1' } }] : [] },
      };
    },
  );

describe('alloWebhookHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(SIGNED_AT);
    vi.stubEnv('APPLICATION_ID', 'application-1');
    mocks.kvGet.mockImplementation(async (key: string) =>
      key === `allo-webhook:${CONNECTION_ID}` ? REGISTRATION : null,
    );
    mocks.mutation.mockResolvedValue({});
    mockCallLookups();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should save a signed call.completed event as a Call', async () => {
    await expect(alloWebhookHandler(buildRoutePayload())).resolves.toEqual({
      success: true,
      callId: 'cll_1',
      outcome: 'CREATED',
    });
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      createCall: {
        __args: {
          data: expect.objectContaining({
            title: 'Call with Marie Dupont',
            externalId: 'cll_1',
            applicationId: 'application-1',
          }),
        },
        id: true,
      },
    });
  });

  it.each([
    {
      name: 'five minutes late',
      offsetSeconds: 300,
      expected: { success: true },
    },
    {
      name: 'more than five minutes late',
      offsetSeconds: 301,
      expected: { status: 401 },
    },
    {
      name: 'more than five minutes early',
      offsetSeconds: -301,
      expected: { status: 401 },
    },
  ])(
    'should judge a delivery handled $name',
    async ({ offsetSeconds, expected }) => {
      vi.setSystemTime(SIGNED_AT + offsetSeconds * 1000);

      await expect(
        alloWebhookHandler(buildRoutePayload()),
      ).resolves.toMatchObject(expected);
    },
  );

  it('should refuse a delivery signed with another secret', async () => {
    await expect(
      alloWebhookHandler(
        buildRoutePayload({
          signature: sign({
            rawBody: CALL_COMPLETED_BODY,
            key: Buffer.from('another-key'),
          }),
        }),
      ),
    ).resolves.toMatchObject({ status: 401 });
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('should refuse a delivery that names no connection', async () => {
    await expect(
      alloWebhookHandler(buildRoutePayload({ queryStringParameters: {} })),
    ).resolves.toMatchObject({ status: 410 });
  });

  it('should refuse a delivery for a connection with no registration', async () => {
    mocks.kvGet.mockResolvedValue(null);

    await expect(
      alloWebhookHandler(buildRoutePayload()),
    ).resolves.toMatchObject({ status: 410 });
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('should refuse a call.completed event without a call id', async () => {
    const rawBody = JSON.stringify({ topic: 'call.completed', data: {} });

    await expect(
      alloWebhookHandler(buildRoutePayload({ rawBody })),
    ).resolves.toMatchObject({ status: 400 });
  });

  it('should acknowledge topics other than call.completed without writing', async () => {
    const rawBody = JSON.stringify({
      topic: 'tag.added',
      data: { call_id: 'cll_1', tag_key: 'urgent' },
    });

    await expect(
      alloWebhookHandler(buildRoutePayload({ rawBody })),
    ).resolves.toEqual({ success: true, skipped: true, topic: 'tag.added' });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'Twenty cannot save the call',
      failure: 'server down',
      breakDependency: () =>
        mocks.mutation.mockRejectedValue(new Error('server down')),
      expectedLog: `cll_1 of Allo connection ${CONNECTION_ID} failed: server down`,
    },
    {
      name: 'the registration cannot be read',
      failure: 'kv.get() failed: HTTP 503',
      breakDependency: () =>
        mocks.kvGet.mockRejectedValue(new Error('kv.get() failed: HTTP 503')),
      expectedLog: 'kv.get() failed: HTTP 503',
    },
  ])(
    'should answer a fixed 503 so Allo redelivers when $name',
    async ({ failure, breakDependency, expectedLog }) => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      breakDependency();

      const result = await alloWebhookHandler(buildRoutePayload());

      expect(result).toEqual(
        expect.objectContaining({
          status: 503,
          body: { error: 'Could not save the Allo call, try again later' },
        }),
      );
      expect(JSON.stringify(result)).not.toContain(failure);
      expect(console.error).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(expectedLog),
      );
    },
  );
});
