import { describe, expect, it, vi } from 'vitest';

import { createFakeAlloDependencies } from 'src/logic-functions/handlers/__tests__/create-fake-allo-dependencies';
import {
  CONNECTION_ID,
  OTHER_CONNECTION_ID,
  FUNCTIONS_URL,
  REGISTRATION_FAILURE_KEY,
  REGISTRATION_KEY,
  WEBHOOK_URL,
  registerAlloConnection,
} from 'src/logic-functions/handlers/__tests__/register-allo-connection';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

describe('alloRegisterConnectionHandler', () => {
  it('should create a call.completed webhook that names the connection and store its secret', async () => {
    const dependencies = createFakeAlloDependencies();

    await expect(registerAlloConnection({ dependencies })).resolves.toEqual({
      webhookId: 'ep_created_1',
    });
    expect(
      dependencies.alloApiClient.createWebhook,
    ).toHaveBeenCalledExactlyOnceWith({
      url: WEBHOOK_URL,
      topics: ['call.completed'],
    });
    expect(dependencies.store.get(REGISTRATION_KEY)).toEqual({
      webhookId: 'ep_created_1',
      signingSecret: 'whsec_created_1',
    });
  });

  it('should clear a recorded registration failure', async () => {
    const dependencies = createFakeAlloDependencies({
      storedEntries: { [REGISTRATION_FAILURE_KEY]: true },
    });

    await registerAlloConnection({ dependencies });

    expect(dependencies.store.has(REGISTRATION_FAILURE_KEY)).toBe(false);
  });

  it('should serve the webhook under /s on the API url when Twenty gives no functions url', async () => {
    const dependencies = createFakeAlloDependencies();

    await registerAlloConnection({
      dependencies,
      functionsUrl: '',
      apiUrl: 'https://twenty.acme.com/',
    });

    expect(dependencies.alloApiClient.createWebhook).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `https://twenty.acme.com/s/webhook/allo?connectionId=${CONNECTION_ID}`,
      }),
    );
  });

  it('should fail before calling Allo when no Twenty url is known', async () => {
    const dependencies = createFakeAlloDependencies();

    await expect(
      registerAlloConnection({ dependencies, functionsUrl: '', apiUrl: '' }),
    ).rejects.toThrow('TWENTY_FUNCTIONS_URL or TWENTY_API_URL');
    expect(dependencies.createAlloApiClient).not.toHaveBeenCalled();
  });
  it('should adopt the webhook of a run that failed to store it instead of creating a second one', async () => {
    const dependencies = createFakeAlloDependencies();

    vi.mocked(dependencies.keyValueStore.set).mockRejectedValueOnce(
      new Error('key-value store unavailable'),
    );

    await expect(registerAlloConnection({ dependencies })).rejects.toThrow(
      'key-value store unavailable',
    );
    await expect(registerAlloConnection({ dependencies })).resolves.toEqual({
      webhookId: 'ep_created_1',
    });
    expect(dependencies.alloApiClient.createWebhook).toHaveBeenCalledTimes(1);
    expect(dependencies.alloWebhooks.size).toBe(1);
    expect(dependencies.store.get(REGISTRATION_KEY)).toEqual({
      webhookId: 'ep_created_1',
      signingSecret: 'whsec_created_1',
    });
  });

  it('should keep the stored webhook on reconnect and read its secret from Allo again', async () => {
    const dependencies = createFakeAlloDependencies({
      webhooks: [
        {
          id: 'ep_stored',
          url: WEBHOOK_URL,
          isEnabled: true,
          signingSecret: 'whsec_rotated_in_allo',
        },
      ],
      storedEntries: {
        [REGISTRATION_KEY]: {
          webhookId: 'ep_stored',
          signingSecret: 'whsec_stored',
        },
      },
    });

    await expect(registerAlloConnection({ dependencies })).resolves.toEqual({
      webhookId: 'ep_stored',
    });
    expect(dependencies.alloApiClient.createWebhook).not.toHaveBeenCalled();
    expect(
      dependencies.alloApiClient.getWebhookSigningSecret,
    ).toHaveBeenCalledExactlyOnceWith('ep_stored');
    expect(dependencies.store.get(REGISTRATION_KEY)).toEqual({
      webhookId: 'ep_stored',
      signingSecret: 'whsec_rotated_in_allo',
    });
  });

  it('should create a new webhook and drop the old one when Allo does not return its secret', async () => {
    const dependencies = createFakeAlloDependencies({
      webhooks: [
        {
          id: 'ep_without_secret',
          url: WEBHOOK_URL,
          isEnabled: true,
          signingSecret: null,
        },
      ],
    });

    await expect(registerAlloConnection({ dependencies })).resolves.toEqual({
      webhookId: 'ep_created_1',
    });
    expect([...dependencies.alloWebhooks.keys()]).toEqual(['ep_created_1']);
  });

  it('should create a new webhook when the listed one is gone by the time its secret is read', async () => {
    const dependencies = createFakeAlloDependencies({
      webhooks: [
        {
          id: 'ep_vanishing',
          url: WEBHOOK_URL,
          isEnabled: true,
          signingSecret: 'whsec_vanishing',
        },
      ],
    });

    vi.mocked(
      dependencies.alloApiClient.getWebhookSigningSecret,
    ).mockRejectedValueOnce(
      new AlloApiError({
        method: 'GET',
        path: '/v2/api/webhooks/ep_vanishing',
        status: 404,
        code: 'NOT_FOUND',
      }),
    );

    await expect(registerAlloConnection({ dependencies })).resolves.toEqual({
      webhookId: 'ep_created_1',
    });
    expect(dependencies.store.get(REGISTRATION_KEY)).toEqual({
      webhookId: 'ep_created_1',
      signingSecret: 'whsec_created_1',
    });
  });

  it('should refuse a payload without a connection id before calling anything', async () => {
    const dependencies = createFakeAlloDependencies();

    await expect(
      registerAlloConnection({ dependencies, connectedAccountId: '' }),
    ).rejects.toThrow('requires a connectedAccountId');
    expect(dependencies.createAlloApiClient).not.toHaveBeenCalled();
  });

  it('should replace a disabled or moved webhook and leave other connections alone', async () => {
    const dependencies = createFakeAlloDependencies({
      webhooks: [
        {
          id: 'ep_disabled',
          url: WEBHOOK_URL,
          isEnabled: false,
          signingSecret: 'whsec_disabled',
        },
        {
          id: 'ep_old_domain',
          url: `https://old.example.com/s/webhook/allo?connectionId=${CONNECTION_ID}`,
          isEnabled: true,
          signingSecret: 'whsec_old_domain',
        },
        {
          id: 'ep_other_connection',
          url: `${FUNCTIONS_URL}/webhook/allo?connectionId=${OTHER_CONNECTION_ID}`,
          isEnabled: true,
          signingSecret: 'whsec_other',
        },
        {
          id: 'ep_manual',
          url: 'https://hooks.example.com/allo',
          isEnabled: true,
          signingSecret: 'whsec_manual',
        },
      ],
    });

    await expect(registerAlloConnection({ dependencies })).resolves.toEqual({
      webhookId: 'ep_created_1',
    });
    expect([...dependencies.alloWebhooks.keys()].sort()).toEqual([
      'ep_created_1',
      'ep_manual',
      'ep_other_connection',
    ]);
  });
});
