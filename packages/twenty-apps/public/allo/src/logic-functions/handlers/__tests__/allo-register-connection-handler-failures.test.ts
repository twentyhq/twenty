import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { describe, expect, it, vi } from 'vitest';

import { createFakeAlloDependencies } from 'src/logic-functions/handlers/__tests__/create-fake-allo-dependencies';
import {
  CONNECTION_ID,
  WEBHOOK_URL,
  REGISTRATION_KEY,
  buildAlloApiError,
  registerAlloConnection,
} from 'src/logic-functions/handlers/__tests__/register-allo-connection';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';
import { AlloUnreachableError } from 'src/logic-functions/utils/allo-unreachable-error.util';

describe('alloRegisterConnectionHandler failures', () => {
  it.each([
    ['a rate limit', buildAlloApiError(429)],
    ['an Allo outage', buildAlloApiError(503)],
    [
      'a network failure',
      new AlloUnreachableError({
        method: 'POST',
        path: '/v2/api/webhooks',
        error: new TypeError('fetch failed'),
      }),
    ],
  ])('should ask the platform to retry after %s', async (_label, error) => {
    const dependencies = createFakeAlloDependencies();

    vi.mocked(dependencies.alloApiClient.createWebhook).mockRejectedValueOnce(
      error,
    );

    await expect(
      registerAlloConnection({ dependencies }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it.each([400, 403])(
    'should not retry an Allo refusal with status %i',
    async (status) => {
      const dependencies = createFakeAlloDependencies();

      vi.mocked(dependencies.alloApiClient.createWebhook).mockRejectedValueOnce(
        buildAlloApiError(status),
      );

      const error = await registerAlloConnection({ dependencies }).catch(
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(AlloApiError);
      expect(error).not.toBeInstanceOf(RetryableLogicFunctionError);
    },
  );

  it('should retry a key-value store failure', async () => {
    const dependencies = createFakeAlloDependencies();

    vi.mocked(dependencies.keyValueStore.set).mockRejectedValueOnce(
      new Error('key-value store unavailable'),
    );

    await expect(
      registerAlloConnection({ dependencies }),
    ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it.each([
    ['its API key is cleared', async () => ({ accessToken: null })],
    [
      'it can no longer be read',
      async () => {
        throw new Error(
          `Connection ${CONNECTION_ID} could not be refreshed; ask the user to reconnect`,
        );
      },
    ],
  ])(
    'should undo its registration and retry when the connection is disconnected meanwhile and %s',
    async (_label, readAfterRegistering) => {
      const dependencies = createFakeAlloDependencies();
      const getConnection = vi
        .fn<(id: string) => Promise<{ accessToken: string | null }>>()
        .mockResolvedValueOnce({ accessToken: 'ak_live_test_key' })
        .mockImplementationOnce(readAfterRegistering);

      await expect(
        registerAlloConnection({ dependencies, getConnection }),
      ).rejects.toBeInstanceOf(RetryableLogicFunctionError);
      expect(dependencies.store.has(REGISTRATION_KEY)).toBe(false);
      expect(dependencies.alloWebhooks.size).toBe(0);
    },
  );

  it.each([
    ['refuses', 403],
    ['is down', 503],
  ])(
    'should keep a working registration when Allo %s deleting a stale webhook',
    async (_label, status) => {
      const dependencies = createFakeAlloDependencies({
        webhooks: [
          {
            id: 'ep_disabled',
            url: WEBHOOK_URL,
            isEnabled: false,
            signingSecret: 'whsec_disabled',
          },
        ],
      });
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      vi.mocked(dependencies.alloApiClient.deleteWebhook).mockRejectedValueOnce(
        buildAlloApiError(status),
      );

      await expect(registerAlloConnection({ dependencies })).resolves.toEqual({
        webhookId: 'ep_created_1',
      });
      expect(dependencies.store.get(REGISTRATION_KEY)).toEqual({
        webhookId: 'ep_created_1',
        signingSecret: 'whsec_created_1',
      });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('ep_disabled'));
      expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('whsec_'));

      warn.mockRestore();
    },
  );
});
