import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { buildRoutePayload } from 'src/logic-functions/handlers/__tests__/build-route-payload';

const mocks = vi.hoisted(() => ({ kvGet: vi.fn() }));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  kv: { get: mocks.kvGet },
}));

const { alloWebhookResolverHandler } =
  await import('src/logic-functions/handlers/allo-webhook-resolver-handler');

const RECEIVED_AT = 1_765_270_800_000;
const CONNECTION_ID = 'c0a9a7a4-4f9e-4f43-9d6c-0b6f3d1d2e11';
const WORKSPACE_ID = '7d1f0a52-3c64-4b0e-8f0a-2a5c9e6b1d43';
const ROUTE_PAYLOAD = buildRoutePayload({
  queryStringParameters: { connectionId: CONNECTION_ID },
  headers: { 'webhook-id': 'msg_1' },
  rawBody: '{"topic":"call.completed"}',
});
const GONE_STATUS = 410;

describe('alloWebhookResolverHandler', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(RECEIVED_AT);
    mocks.kvGet.mockResolvedValue(WORKSPACE_ID);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should send the untouched delivery and its arrival time to the workspace that claimed the connection', async () => {
    await expect(alloWebhookResolverHandler(ROUTE_PAYLOAD)).resolves.toEqual({
      workspaceId: WORKSPACE_ID,
      targetLogicFunctionUniversalIdentifier:
        ALLO_WEBHOOK_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
      payload: { ...ROUTE_PAYLOAD, receivedAt: RECEIVED_AT },
    });
    expect(mocks.kvGet).toHaveBeenCalledExactlyOnceWith(
      `allo-connection:${CONNECTION_ID}`,
      { scope: 'SERVER' },
    );
  });

  it.each<{ name: string; queryStringParameters: Record<string, string> }>([
    { name: 'no connection', queryStringParameters: {} },
    {
      name: 'an empty connection',
      queryStringParameters: { connectionId: '' },
    },
  ])(
    'should answer 410 to a delivery that names $name',
    async ({ queryStringParameters }) => {
      await expect(
        alloWebhookResolverHandler(
          buildRoutePayload({ queryStringParameters }),
        ),
      ).resolves.toMatchObject({ status: GONE_STATUS });
      expect(mocks.kvGet).not.toHaveBeenCalled();
    },
  );

  it('should answer 410 when no workspace claimed the connection', async () => {
    mocks.kvGet.mockResolvedValue(null);

    await expect(
      alloWebhookResolverHandler(ROUTE_PAYLOAD),
    ).resolves.toMatchObject({ status: GONE_STATUS });
  });

  it('should fail when the claim cannot be read, so Allo delivers again', async () => {
    mocks.kvGet.mockRejectedValue(new Error('kv.get() failed: HTTP 503'));

    await expect(alloWebhookResolverHandler(ROUTE_PAYLOAD)).rejects.toThrow(
      'kv.get() failed: HTTP 503',
    );
  });
});
