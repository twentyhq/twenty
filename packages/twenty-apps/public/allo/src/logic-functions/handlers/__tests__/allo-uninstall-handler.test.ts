import { afterEach, describe, expect, it, vi } from 'vitest';

import { alloUninstallHandler } from 'src/logic-functions/handlers/allo-uninstall-handler';
import { createFakeAlloDependencies } from 'src/logic-functions/handlers/__tests__/create-fake-allo-dependencies';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

const FIRST_CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const SECOND_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';

const buildWebhook = ({
  id,
  connectionId,
}: {
  id: string;
  connectionId: string;
}) => ({
  id,
  url: `https://acme.withtwenty.com/webhook/allo?connectionId=${connectionId}`,
  isEnabled: true,
  signingSecret: `whsec_${id}`,
});

const CONNECTIONS = [
  { id: FIRST_CONNECTION_ID, accessToken: 'ak_live_first' },
  { id: SECOND_CONNECTION_ID, accessToken: 'ak_live_second' },
];

describe('alloUninstallHandler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should delete the webhook of every remaining connection and forget it', async () => {
    const dependencies = createFakeAlloDependencies({
      storedEntries: {
        [`allo-webhook:${FIRST_CONNECTION_ID}`]: {
          webhookId: 'ep_first',
          signingSecret: 'whsec_ep_first',
        },
        [`allo-webhook-registration-failed:${SECOND_CONNECTION_ID}`]: true,
      },
      webhooks: [
        buildWebhook({ id: 'ep_first', connectionId: FIRST_CONNECTION_ID }),
        buildWebhook({ id: 'ep_second', connectionId: SECOND_CONNECTION_ID }),
        {
          id: 'ep_manual',
          url: 'https://hooks.example.com/allo',
          isEnabled: true,
          signingSecret: 'whsec_manual',
        },
      ],
    });

    await expect(
      alloUninstallHandler({
        listConnections: async () => CONNECTIONS,
        createAlloApiClient: dependencies.createAlloApiClient,
        keyValueStore: dependencies.keyValueStore,
      }),
    ).resolves.toEqual({ deletedWebhookCount: 2, failedConnectionCount: 0 });
    expect([...dependencies.alloWebhooks.keys()]).toEqual(['ep_manual']);
    expect(dependencies.store.size).toBe(0);
  });

  it('should go on with the other connections when one fails', async () => {
    const dependencies = createFakeAlloDependencies({
      webhooks: [
        buildWebhook({ id: 'ep_first', connectionId: FIRST_CONNECTION_ID }),
        buildWebhook({ id: 'ep_second', connectionId: SECOND_CONNECTION_ID }),
      ],
    });
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    vi.mocked(dependencies.alloApiClient.listWebhooks).mockRejectedValueOnce(
      new AlloApiError({
        method: 'GET',
        path: '/v2/api/webhooks',
        status: 401,
        code: 'API_KEY_INVALID',
      }),
    );

    await expect(
      alloUninstallHandler({
        listConnections: async () => CONNECTIONS,
        createAlloApiClient: dependencies.createAlloApiClient,
        keyValueStore: dependencies.keyValueStore,
      }),
    ).resolves.toEqual({ deletedWebhookCount: 1, failedConnectionCount: 1 });
    expect([...dependencies.alloWebhooks.keys()]).toEqual(['ep_first']);
    expect(error).toHaveBeenCalledWith(
      expect.stringContaining(FIRST_CONNECTION_ID),
    );
    expect(error).not.toHaveBeenCalledWith(
      expect.stringContaining('ak_live_first'),
    );
  });

  it('should only forget a connection without a key', async () => {
    const dependencies = createFakeAlloDependencies({
      webhooks: [
        buildWebhook({ id: 'ep_first', connectionId: FIRST_CONNECTION_ID }),
      ],
      storedEntries: {
        [`allo-webhook-registration-failed:${FIRST_CONNECTION_ID}`]: true,
      },
    });

    await expect(
      alloUninstallHandler({
        listConnections: async () => [
          { id: FIRST_CONNECTION_ID, accessToken: null },
        ],
        createAlloApiClient: dependencies.createAlloApiClient,
        keyValueStore: dependencies.keyValueStore,
      }),
    ).resolves.toEqual({ deletedWebhookCount: 0, failedConnectionCount: 0 });
    expect(dependencies.createAlloApiClient).not.toHaveBeenCalled();
    expect(dependencies.store.size).toBe(0);
  });
});
