import { describe, expect, it, vi } from 'vitest';

import { alloIdentifyAccountHandler } from 'src/logic-functions/handlers/allo-identify-account-handler';
import { type AlloApiKeyInfo } from 'src/logic-functions/types/allo-api-key-info.type';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

const API_KEY = 'ak_live_test_key';

const identify = ({
  getApiKeyInfo,
  functionsUrl = 'https://acme.withtwenty.com',
  apiUrl = 'https://api.twenty.com',
}: {
  getApiKeyInfo: () => Promise<AlloApiKeyInfo>;
  functionsUrl?: string;
  apiUrl?: string;
}) => {
  const createAlloApiClient = vi.fn(() => ({ getApiKeyInfo }));

  return {
    createAlloApiClient,
    result: alloIdentifyAccountHandler({
      payload: { accessToken: API_KEY },
      functionsUrl,
      apiUrl,
      createAlloApiClient,
    }),
  };
};

const WEBHOOK_SCOPE_KEY_INFO = async () => ({
  scopes: ['WEBHOOKS_READ_WRITE'],
  team: { id: 'team-1', name: 'Acme Sales' },
});

describe('alloIdentifyAccountHandler', () => {
  it('should name the connection and its handle after the Allo team of the key', async () => {
    const { createAlloApiClient, result } = identify({
      getApiKeyInfo: async () => ({
        scopes: ['CONVERSATIONS_READ', 'WEBHOOKS_READ_WRITE'],
        team: { id: 'team-1', name: 'Acme Sales' },
      }),
    });

    await expect(result).resolves.toEqual({
      externalAccountId: 'team-1',
      handle: 'Acme Sales',
      name: 'Acme Sales',
    });
    expect(createAlloApiClient).toHaveBeenCalledExactlyOnceWith(API_KEY);
  });

  it('should leave the handle and name to Twenty when the team has no name', async () => {
    await expect(
      identify({
        getApiKeyInfo: async () => ({
          scopes: ['WEBHOOKS_READ_WRITE'],
          team: { id: 'team-1', name: null },
        }),
      }).result,
    ).resolves.toEqual({ externalAccountId: 'team-1' });
  });

  it('should opt out of account matching when the key has no team', async () => {
    await expect(
      identify({
        getApiKeyInfo: async () => ({
          scopes: ['WEBHOOKS_READ_WRITE'],
          team: null,
        }),
      }).result,
    ).resolves.toEqual({ externalAccountId: null });
  });

  it('should refuse a key that cannot manage webhooks', async () => {
    await expect(
      identify({
        getApiKeyInfo: async () => ({
          scopes: ['CONVERSATIONS_READ'],
          team: { id: 'team-1', name: 'Acme Sales' },
        }),
      }).result,
    ).rejects.toThrow('lacks the WEBHOOKS_READ_WRITE scope');
  });

  it('should explain a key Allo rejects without repeating it', async () => {
    const { result } = identify({
      getApiKeyInfo: () =>
        Promise.reject(
          new AlloApiError({
            method: 'GET',
            path: '/v2/api/me',
            status: 401,
            code: 'API_KEY_INVALID',
          }),
        ),
    });

    await expect(result).rejects.toThrow('Allo rejected this API key');
    await expect(result).rejects.not.toThrow(API_KEY);
  });

  it('should report an Allo outage as something to retry', async () => {
    await expect(
      identify({
        getApiKeyInfo: () =>
          Promise.reject(
            new AlloApiError({
              method: 'GET',
              path: '/v2/api/me',
              status: 503,
              code: null,
            }),
          ),
      }).result,
    ).rejects.toThrow('Try again in a moment');
  });

  it('should refuse the key before saving when Twenty has no public address', async () => {
    const { createAlloApiClient, result } = identify({
      getApiKeyInfo: WEBHOOK_SCOPE_KEY_INFO,
      functionsUrl: '',
      apiUrl: '',
    });

    await expect(result).rejects.toThrow('does not know its public address');
    expect(createAlloApiClient).not.toHaveBeenCalled();
  });

  it('should refuse the key when Allo could only deliver over plain HTTP', async () => {
    const { createAlloApiClient, result } = identify({
      getApiKeyInfo: WEBHOOK_SCOPE_KEY_INFO,
      functionsUrl: '',
      apiUrl: 'http://localhost:3000',
    });

    await expect(result).rejects.toThrow(
      'Allo only sends webhooks over HTTPS, and this Twenty server is reached at http://localhost:3000',
    );
    expect(createAlloApiClient).not.toHaveBeenCalled();
  });
});
