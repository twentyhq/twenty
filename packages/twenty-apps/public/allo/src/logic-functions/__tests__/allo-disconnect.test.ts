import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alloDisconnectHandler } from 'src/logic-functions/allo-disconnect';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const OTHER_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const WEBHOOK_ROUTE_URL =
  'https://api.twenty.com/webhooks/server/registration-1/allo';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const CLAIM_KEY = `allo-connection:${CONNECTION_ID}`;
const OTHER_CLAIM_KEY = `allo-connection:${OTHER_CONNECTION_ID}`;
const STORED_WEBHOOK_ID = 'ep_stored';
const OTHER_WEBHOOK_ID = 'ep_other';
const STORED_WEBHOOK_PATH = `/v2/api/webhooks/${STORED_WEBHOOK_ID}`;
const UNAVAILABLE_STATUS = 503;
const KV_ERROR_MESSAGE = 'key-value store unavailable';

const allo = { fake: createFakeAllo() };

const runDisconnectHandlerOrThrow = () =>
  alloDisconnectHandler({ connectedAccountId: CONNECTION_ID });

const listWebhookIds = () => allo.fake.listWebhooks().map(({ id }) => id);

const failDeletingTheStoredWebhook = () =>
  allo.fake.answer({
    method: 'DELETE',
    path: STORED_WEBHOOK_PATH,
    respond: () =>
      Response.json(
        { error: { code: 'UNAVAILABLE' } },
        { status: UNAVAILABLE_STATUS },
      ),
  });

describe('alloDisconnectHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: STORED_WEBHOOK_ID,
      signingSecret: 'whsec_stored',
    });
    fakeLogicFunctionSdk.serverClaims.add(CLAIM_KEY);
    fakeLogicFunctionSdk.serverClaims.add(OTHER_CLAIM_KEY);
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    allo.fake.addWebhooks([
      {
        id: STORED_WEBHOOK_ID,
        url: `${WEBHOOK_ROUTE_URL}?connectionId=${CONNECTION_ID}`,
        enabled: true,
        signing_secret: 'whsec_stored',
      },
      {
        id: OTHER_WEBHOOK_ID,
        url: `${WEBHOOK_ROUTE_URL}?connectionId=${OTHER_CONNECTION_ID}`,
        enabled: true,
        signing_secret: 'whsec_other',
      },
    ]);
    vi.stubGlobal('fetch', allo.fake.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should delete the webhook of the connection in Allo and leave the others', async () => {
    await expect(runDisconnectHandlerOrThrow()).resolves.toBeUndefined();

    expect(listWebhookIds()).toEqual([OTHER_WEBHOOK_ID]);
  });

  it('should forget the signing secret and the claim of the connection only', async () => {
    await runDisconnectHandlerOrThrow();

    expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
    expect([...fakeLogicFunctionSdk.serverClaims]).toEqual([OTHER_CLAIM_KEY]);
  });

  it('should queue forgetting what the connection stored once in-flight pushes have timed out', async () => {
    await runDisconnectHandlerOrThrow();

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        delayMs: 300_000,
        jobs: [
          expect.objectContaining({
            payload: {
              connectedAccountId: CONNECTION_ID,
              runId: expect.any(String),
              objectName: 'people',
              page: 1,
            },
          }),
        ],
      }),
    ]);
  });

  it('should succeed when Allo no longer has the webhook', async () => {
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);

    await expect(runDisconnectHandlerOrThrow()).resolves.toBeUndefined();
  });

  it('should forget the claim without calling Allo when no webhook is stored', async () => {
    const fetchSpy = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetchSpy);
    fakeLogicFunctionSdk.values.delete(REGISTRATION_KEY);
    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: new Error('the connection has no key anymore'),
    });

    await expect(runDisconnectHandlerOrThrow()).resolves.toBeUndefined();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(fakeLogicFunctionSdk.serverClaims.has(CLAIM_KEY)).toBe(false);
  });

  it('should still drop the claim when the stored webhook cannot be read', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'get',
      key: REGISTRATION_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runDisconnectHandlerOrThrow()).rejects.toThrow(
      KV_ERROR_MESSAGE,
    );

    expect(fakeLogicFunctionSdk.serverClaims.has(CLAIM_KEY)).toBe(false);
  });

  it('should still forget the signing secret and delete the webhook when the claim cannot be dropped', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'delete',
      key: CLAIM_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runDisconnectHandlerOrThrow()).rejects.toThrow(
      KV_ERROR_MESSAGE,
    );

    expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
    expect(listWebhookIds()).toEqual([OTHER_WEBHOOK_ID]);
  });

  it('should fail and name the webhook left in Allo when Allo cannot delete it', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    failDeletingTheStoredWebhook();

    await expect(runDisconnectHandlerOrThrow()).rejects.toBeInstanceOf(
      AlloApiError,
    );

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining(STORED_WEBHOOK_ID),
    );
    expect(errorSpy).not.toHaveBeenCalledWith(expect.stringContaining(API_KEY));
  });

  it('should stop accepting deliveries and queue forgetting the keys even when Allo cannot delete the webhook', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    failDeletingTheStoredWebhook();

    await runDisconnectHandlerOrThrow().catch(() => {});

    expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
    expect(fakeLogicFunctionSdk.serverClaims.has(CLAIM_KEY)).toBe(false);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toHaveLength(1);
  });
});
