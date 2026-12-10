import { AppConnectionAuthFailedError } from 'twenty-sdk/logic-function';
import { describe, expect, it, vi } from 'vitest';

import { alloCheckConnectionHandler } from 'src/logic-functions/handlers/allo-check-connection-handler';
import { createFakeAlloDependencies } from 'src/logic-functions/handlers/__tests__/create-fake-allo-dependencies';
import { type GetConnection } from 'src/logic-functions/types/get-connection.type';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';
import { AlloUnreachableError } from 'src/logic-functions/utils/allo-unreachable-error.util';

const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const APPLICATION_ID = 'b6f1c0de-5a4e-4c2b-9d8f-7e6a5b4c3d21';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const REGISTRATION_FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;
const WEBHOOK_URL = `https://api.twenty.com/webhooks/server/7d0f3b8e-2c41-4a6f-9d35-5b1e8c4a2f60/3314bb18-60aa-4b1d-adcd-3550cb0c7ce0?connectionId=${CONNECTION_ID}`;
const RECONNECT_ACTION = {
  label: 'Reconnect',
  location: `/settings/applications/${APPLICATION_ID}/connect/allo?reconnectingConnectedAccountId=${CONNECTION_ID}`,
};

const REGISTERED = {
  [REGISTRATION_KEY]: { webhookId: 'ep_1', signingSecret: 'whsec_1' },
};

const check = ({
  dependencies,
  applicationId = APPLICATION_ID,
  getConnection = async () => ({ accessToken: 'ak_live_test_key' }),
}: {
  dependencies: ReturnType<typeof createFakeAlloDependencies>;
  applicationId?: string;
  getConnection?: GetConnection;
}) =>
  alloCheckConnectionHandler({
    payload: {
      connectionProviderName: 'allo',
      connectedAccountId: CONNECTION_ID,
    },
    applicationId,
    getConnection,
    createAlloApiClient: dependencies.createAlloApiClient,
    keyValueStore: dependencies.keyValueStore,
  });

const buildRegisteredDependencies = ({ isEnabled }: { isEnabled: boolean }) =>
  createFakeAlloDependencies({
    webhooks: [
      { id: 'ep_1', url: WEBHOOK_URL, isEnabled, signingSecret: 'whsec_1' },
    ],
    storedEntries: REGISTERED,
  });

describe('alloCheckConnectionHandler', () => {
  it('should show nothing while the connection is still being set up', async () => {
    const dependencies = createFakeAlloDependencies();

    await expect(check({ dependencies })).resolves.toEqual({ status: 'OK' });
    expect(dependencies.createAlloApiClient).not.toHaveBeenCalled();
  });

  it('should say Allo is not sending calls when setting it up failed for good', async () => {
    const dependencies = createFakeAlloDependencies({
      storedEntries: { [REGISTRATION_FAILURE_KEY]: true },
    });

    await expect(check({ dependencies })).resolves.toEqual({
      status: 'ERROR',
      title: 'Allo is not sending calls to Twenty',
      description: expect.stringContaining('Reconnect'),
      action: RECONNECT_ACTION,
    });
  });

  it('should be OK when the registered webhook is there and enabled', async () => {
    await expect(
      check({ dependencies: buildRegisteredDependencies({ isEnabled: true }) }),
    ).resolves.toEqual({ status: 'OK' });
  });

  it('should report a webhook Allo disabled', async () => {
    await expect(
      check({
        dependencies: buildRegisteredDependencies({ isEnabled: false }),
      }),
    ).resolves.toMatchObject({
      status: 'ERROR',
      title: 'Allo stopped sending calls to Twenty',
      action: RECONNECT_ACTION,
    });
  });

  it('should report a webhook deleted in Allo', async () => {
    const dependencies = createFakeAlloDependencies({
      storedEntries: REGISTERED,
    });

    await expect(check({ dependencies })).resolves.toMatchObject({
      status: 'ERROR',
      title: 'Allo is not sending calls to Twenty',
      description: expect.stringContaining('deleted in Allo'),
    });
  });

  it('should report a key Allo refuses without repeating it', async () => {
    const dependencies = buildRegisteredDependencies({ isEnabled: true });

    vi.mocked(dependencies.alloApiClient.listWebhooks).mockRejectedValueOnce(
      new AlloApiError({
        method: 'GET',
        path: '/v2/api/webhooks',
        status: 401,
        code: 'API_KEY_INVALID',
      }),
    );

    const result = await check({ dependencies });

    expect(result).toMatchObject({
      status: 'ERROR',
      title: 'This Allo API key no longer works',
    });
    expect(JSON.stringify(result)).not.toContain('ak_live_test_key');
  });

  it.each([
    [
      'a network failure',
      new AlloUnreachableError({
        method: 'GET',
        path: '/v2/api/webhooks',
        error: new TypeError('fetch failed'),
      }),
    ],
    [
      'a rate limit',
      new AlloApiError({
        method: 'GET',
        path: '/v2/api/webhooks',
        status: 429,
        code: null,
      }),
    ],
    [
      'an Allo outage',
      new AlloApiError({
        method: 'GET',
        path: '/v2/api/webhooks',
        status: 503,
        code: null,
      }),
    ],
  ])('should throw rather than guess after %s', async (_label, error) => {
    const dependencies = buildRegisteredDependencies({ isEnabled: true });

    vi.mocked(dependencies.alloApiClient.listWebhooks).mockRejectedValueOnce(
      error,
    );

    await expect(check({ dependencies })).rejects.toBe(error);
  });

  it('should throw when Twenty cannot read the connection', async () => {
    await expect(
      check({
        dependencies: buildRegisteredDependencies({ isEnabled: true }),
        getConnection: () =>
          Promise.reject(new AppConnectionAuthFailedError(CONNECTION_ID)),
      }),
    ).rejects.toBeInstanceOf(AppConnectionAuthFailedError);
  });

  it('should leave out the action when the runtime gives no application id', async () => {
    const result = await check({
      dependencies: createFakeAlloDependencies({
        storedEntries: { [REGISTRATION_FAILURE_KEY]: true },
      }),
      applicationId: '',
    });

    expect(result).toMatchObject({ status: 'ERROR' });
    expect(result).not.toHaveProperty('action');
  });
});
