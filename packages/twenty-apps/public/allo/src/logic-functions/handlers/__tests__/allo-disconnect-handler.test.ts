import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppConnectionAuthFailedError } from 'twenty-sdk/logic-function';

import { alloDisconnectHandler } from 'src/logic-functions/handlers/allo-disconnect-handler';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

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
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;

const allo = { fake: createFakeAllo() };

const disconnect = () =>
  alloDisconnectHandler({
    connectionProviderId: 'provider-1',
    connectionProviderName: 'allo',
    connectedAccountId: CONNECTION_ID,
  });

const disconnectError = () =>
  disconnect().then(
    () => new Error('expected the disconnect to fail'),
    (error: Error) => error,
  );

describe('alloDisconnectHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: 'ep_stored',
      signingSecret: 'whsec_stored',
    });
    fakeLogicFunctionSdk.values.set(FAILURE_KEY, true);
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    allo.fake.addWebhooks([
      {
        id: 'ep_stored',
        url: `https://acme.withtwenty.com/webhook/allo?connectionId=${CONNECTION_ID}`,
        signing_secret: 'whsec_stored',
      },
      {
        id: 'ep_other_connection',
        url: `https://acme.withtwenty.com/webhook/allo?connectionId=${OTHER_CONNECTION_ID}`,
        signing_secret: 'whsec_other',
      },
    ]);
    vi.stubGlobal('fetch', allo.fake.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should delete the connection webhook in Allo and forget its secret', async () => {
    await expect(disconnect()).resolves.toEqual({ deletedWebhookCount: 1 });
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual([
      'ep_other_connection',
    ]);
    expect(fakeLogicFunctionSdk.values.size).toBe(0);
  });

  it('should end quietly on the keyless run Twenty makes on delete', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await disconnect();
    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: new Error(`Connection ${CONNECTION_ID} could not be refreshed`),
    });

    await expect(disconnect()).resolves.toEqual({ deletedWebhookCount: 0 });
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual([
      'ep_other_connection',
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('should forget the secret and name the webhook left behind when Allo cannot be reached', async () => {
    allo.fake.answer({
      method: 'DELETE',
      path: '/v2/api/webhooks/ep_stored',
      respond: () => new Response(null, { status: 503 }),
    });

    const error = await disconnectError();

    expect(error.message).toContain('webhook ep_stored');
    expect(error.message).not.toContain('whsec_stored');
    expect(error.message).not.toContain(API_KEY);
    expect(fakeLogicFunctionSdk.values.size).toBe(0);
  });

  it('should report a connection it cannot read while a webhook is registered', async () => {
    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: new Error('metadata API timed out'),
    });

    await expect(disconnect()).rejects.toThrow('webhook ep_stored');
    expect(fakeLogicFunctionSdk.values.size).toBe(0);
  });

  it.each([
    {
      name: 'the connection is flagged as needing a reconnect',
      breakAccess: () =>
        fakeLogicFunctionSdk.breakConnection({
          id: CONNECTION_ID,
          error: new AppConnectionAuthFailedError(CONNECTION_ID),
        }),
    },
    {
      name: 'the connection has no API key',
      breakAccess: () =>
        fakeLogicFunctionSdk.setConnection({
          id: CONNECTION_ID,
          accessToken: null,
        }),
    },
    {
      name: 'Allo no longer accepts the key',
      breakAccess: () =>
        fakeLogicFunctionSdk.setConnection({
          id: CONNECTION_ID,
          accessToken: 'ak_live_revoked_key',
        }),
    },
  ])(
    'should forget the secret and warn about the webhook left behind when $name',
    async ({ breakAccess }) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      breakAccess();

      await expect(disconnect()).resolves.toEqual({ deletedWebhookCount: 0 });
      expect(fakeLogicFunctionSdk.values.size).toBe(0);
      expect(allo.fake.listWebhooks()).toHaveLength(2);
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('ep_stored'),
      );
      expect(JSON.stringify(warn.mock.calls)).not.toContain('whsec_');
      expect(JSON.stringify(warn.mock.calls)).not.toContain('ak_live');
    },
  );
});
