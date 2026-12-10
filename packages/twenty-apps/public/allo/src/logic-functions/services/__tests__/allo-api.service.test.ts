import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloUnreachableError } from 'src/logic-functions/types/allo-unreachable-error';

const API_KEY = 'ak_live_test_key';
const WEBHOOK_URL =
  'https://acme.withtwenty.com/webhook/allo?connectionId=connection-1';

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

  it('should put a timeout on every request to Allo', async () => {
    const fetch = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetch);

    await new AlloApiService(API_KEY).getApiKeyInfoOrThrow();

    expect(fetch.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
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
      respond: () => {
        const response = new Response('{"data": []}', { status: 200 });

        vi.spyOn(response, 'json').mockRejectedValueOnce(
          new DOMException('The operation was aborted', 'TimeoutError'),
        );

        return response;
      },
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

  it('should create a webhook and return the secret Allo shows only once', async () => {
    const fetch = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetch);

    await expect(
      new AlloApiService(API_KEY).createWebhookOrThrow({
        url: WEBHOOK_URL,
        topics: ['call.completed'],
      }),
    ).resolves.toEqual({
      id: 'ep_created_1',
      signingSecret: 'whsec_created_1',
    });
    expect(
      new Headers(fetch.mock.calls[0][1]?.headers).get('Content-Type'),
    ).toBe('application/json');
    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({ url: WEBHOOK_URL, topics: ['call.completed'] }),
    ]);
  });

  it('should read the secret of a created webhook when Allo leaves it out', async () => {
    allo.fake.addWebhooks([
      { id: 'ep_1', url: WEBHOOK_URL, signing_secret: 'whsec_read_back' },
    ]);
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/webhooks',
      respond: () => Response.json({ data: { id: 'ep_1' } }, { status: 201 }),
    });

    await expect(
      new AlloApiService(API_KEY).createWebhookOrThrow({
        url: WEBHOOK_URL,
        topics: ['call.completed'],
      }),
    ).resolves.toEqual({ id: 'ep_1', signingSecret: 'whsec_read_back' });
  });

  it('should list webhooks, reading one that does not say it is enabled as disabled', async () => {
    allo.fake.addWebhooks([
      {
        id: 'ep_1',
        url: WEBHOOK_URL,
        enabled: true,
        signing_secret: 'whsec_1',
      },
      { id: 'ep_2', url: WEBHOOK_URL, signing_secret: 'whsec_2' },
    ]);

    await expect(
      new AlloApiService(API_KEY).listWebhooksOrThrow(),
    ).resolves.toEqual([
      { id: 'ep_1', url: WEBHOOK_URL, isEnabled: true },
      { id: 'ep_2', url: WEBHOOK_URL, isEnabled: false },
    ]);
  });

  it('should answer null for a webhook read without a signing secret', async () => {
    allo.fake.addWebhooks([
      { id: 'ep_1', url: WEBHOOK_URL, signing_secret: null },
    ]);

    await expect(
      new AlloApiService(API_KEY).getWebhookSigningSecretOrThrow('ep_1'),
    ).resolves.toBeNull();
  });

  it('should delete webhooks, counting one already gone as deleted', async () => {
    allo.fake.addWebhooks([
      { id: 'ep_1', url: WEBHOOK_URL, signing_secret: 'whsec_1' },
    ]);

    await expect(
      new AlloApiService(API_KEY).deleteWebhooksOrThrow(['ep_gone', 'ep_1']),
    ).resolves.toBeUndefined();
    expect(allo.fake.listWebhooks()).toEqual([]);
  });
});
