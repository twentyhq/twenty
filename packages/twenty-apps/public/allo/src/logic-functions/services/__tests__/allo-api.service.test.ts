import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';

const API_KEY = 'ak_live_test_key';

const allo = { fake: createFakeAllo() };

const getApiKeyInfoError = () =>
  new AlloApiService(API_KEY)
    .getApiKeyInfoOrThrow()
    .catch((error: unknown) => error);

describe('AlloApiService', () => {
  beforeEach(() => {
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: ['WEBHOOKS_READ_WRITE'],
      team: { id: 'team-1', name: 'Acme Sales' },
    });
    vi.stubGlobal('fetch', allo.fake.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should send the key with the Api-Key scheme and read the data envelope', async () => {
    await expect(
      new AlloApiService(API_KEY).getApiKeyInfoOrThrow(),
    ).resolves.toEqual({
      scopes: ['WEBHOOKS_READ_WRITE'],
      team: { id: 'team-1', name: 'Acme Sales' },
    });
  });

  it('should surface the Allo error code without the key', async () => {
    allo.fake.answer({
      method: 'GET',
      path: '/v2/api/me',
      respond: () =>
        Response.json(
          { error: { code: 'API_KEY_INSUFFICIENT_SCOPE' } },
          { status: 403 },
        ),
    });

    const error = await getApiKeyInfoError();

    expect(error).toEqual(
      new AlloApiError({
        method: 'GET',
        path: '/v2/api/me',
        status: 403,
        code: 'API_KEY_INSUFFICIENT_SCOPE',
      }),
    );
    expect(String(error)).not.toContain(API_KEY);
  });

  it.each([
    {
      name: 'a success body that is not JSON as an unexpected response',
      respond: () => new Response('<html>', { status: 200 }),
      isUnreachable: false,
      expectedMessage: 'Allo GET /v2/api/me returned an unexpected response',
    },
    {
      name: 'a body cut off while reading as unreachable',
      respond: () =>
        new Response(
          new ReadableStream({
            start: (controller) =>
              controller.error(
                new DOMException('The operation was aborted', 'TimeoutError'),
              ),
          }),
          { status: 200 },
        ),
      isUnreachable: true,
      expectedMessage: 'could not be reached',
    },
    {
      name: 'a request that never reached Allo as unreachable',
      respond: () => Promise.reject(new TypeError('fetch failed')),
      isUnreachable: true,
      expectedMessage: 'could not be reached: fetch failed',
    },
  ])(
    'should report $name',
    async ({ respond, isUnreachable, expectedMessage }) => {
      allo.fake.answer({ method: 'GET', path: '/v2/api/me', respond });

      const error = await getApiKeyInfoError();

      expect(error instanceof AlloUnreachableError).toBe(isUnreachable);
      expect(String(error)).toContain(expectedMessage);
      expect(String(error)).not.toContain(API_KEY);
    },
  );
});
