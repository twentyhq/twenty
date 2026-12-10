import { AppConnectionAuthFailedError } from 'twenty-sdk/logic-function';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { alloDisconnectHandler } from 'src/logic-functions/handlers/allo-disconnect-handler';
import { createFakeAlloDependencies } from 'src/logic-functions/handlers/__tests__/create-fake-allo-dependencies';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const OTHER_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const REGISTRATION_FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;

const buildDependencies = () =>
  createFakeAlloDependencies({
    webhooks: [
      {
        id: 'ep_stored',
        url: `https://acme.withtwenty.com/webhook/allo?connectionId=${CONNECTION_ID}`,
        isEnabled: true,
        signingSecret: 'whsec_stored',
      },
      {
        id: 'ep_other_connection',
        url: `https://acme.withtwenty.com/webhook/allo?connectionId=${OTHER_CONNECTION_ID}`,
        isEnabled: true,
        signingSecret: 'whsec_other',
      },
    ],
    storedEntries: {
      [REGISTRATION_KEY]: {
        webhookId: 'ep_stored',
        signingSecret: 'whsec_stored',
      },
      [REGISTRATION_FAILURE_KEY]: true,
    },
  });

const expectLocalStateRemoved = (
  dependencies: ReturnType<typeof createFakeAlloDependencies>,
) => {
  expect(dependencies.store.size).toBe(0);
};

const getConnectionWithKey = () =>
  Promise.resolve({ accessToken: 'ak_live_test_key' });

const getConnectionWithoutKey = () =>
  Promise.reject(
    new Error(
      `getConnection() failed: Connection ${CONNECTION_ID} could not be refreshed; ask the user to reconnect`,
    ),
  );

const disconnect = ({
  dependencies,
  getConnection = getConnectionWithKey,
}: {
  dependencies: ReturnType<typeof createFakeAlloDependencies>;
  getConnection?: (id: string) => Promise<{ accessToken: string }>;
}) =>
  alloDisconnectHandler({
    payload: { connectedAccountId: CONNECTION_ID },
    getConnection,
    createAlloApiClient: dependencies.createAlloApiClient,
    keyValueStore: dependencies.keyValueStore,
  });

describe('alloDisconnectHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should delete the connection webhook in Allo and forget its secret', async () => {
    const dependencies = buildDependencies();

    await expect(disconnect({ dependencies })).resolves.toEqual({
      deletedWebhookCount: 1,
    });
    expect([...dependencies.alloWebhooks.keys()]).toEqual([
      'ep_other_connection',
    ]);
    expectLocalStateRemoved(dependencies);
  });

  it('should end quietly on the keyless run Twenty makes on delete', async () => {
    const dependencies = buildDependencies();

    await disconnect({ dependencies });

    await expect(
      disconnect({ dependencies, getConnection: getConnectionWithoutKey }),
    ).resolves.toEqual({ deletedWebhookCount: 0 });
    expect(dependencies.alloWebhooks.has('ep_other_connection')).toBe(true);
  });

  it('should forget the secret and name the webhook left behind when Allo cannot be reached', async () => {
    const dependencies = buildDependencies();

    vi.mocked(dependencies.alloApiClient.deleteWebhook).mockRejectedValueOnce(
      new AlloApiError({
        method: 'DELETE',
        path: '/v2/api/webhooks/ep_stored',
        status: 503,
        code: null,
      }),
    );

    const error = await disconnect({ dependencies }).then(
      () => new Error('expected the disconnect to fail'),
      (caught: Error) => caught,
    );

    expect(error.message).toContain('webhook ep_stored');
    expect(error.message).not.toContain('whsec_stored');
    expect(error.message).not.toContain('ak_live_test_key');
    expectLocalStateRemoved(dependencies);
  });

  it('should forget the secret when the connection is flagged as needing a reconnect', async () => {
    const dependencies = buildDependencies();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(
      disconnect({
        dependencies,
        getConnection: () =>
          Promise.reject(new AppConnectionAuthFailedError(CONNECTION_ID)),
      }),
    ).resolves.toEqual({ deletedWebhookCount: 0 });
    expect(dependencies.createAlloApiClient).not.toHaveBeenCalled();
    expect(dependencies.store.has(REGISTRATION_KEY)).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('ep_stored'));
    expect(warn).not.toHaveBeenCalledWith(
      expect.stringContaining('whsec_stored'),
    );
  });

  it('should report a connection it cannot read while a webhook is registered', async () => {
    const dependencies = buildDependencies();

    await expect(
      disconnect({
        dependencies,
        getConnection: () =>
          Promise.reject(new Error('metadata API timed out')),
      }),
    ).rejects.toThrow('webhook ep_stored');
    expectLocalStateRemoved(dependencies);
  });

  it('should forget the secret when Allo no longer accepts the key', async () => {
    const dependencies = buildDependencies();

    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(dependencies.alloApiClient.listWebhooks).mockRejectedValueOnce(
      new AlloApiError({
        method: 'GET',
        path: '/v2/api/webhooks',
        status: 401,
        code: 'API_KEY_INVALID',
      }),
    );

    await expect(disconnect({ dependencies })).resolves.toEqual({
      deletedWebhookCount: 0,
    });
    expect(dependencies.store.has(REGISTRATION_KEY)).toBe(false);
  });
});
