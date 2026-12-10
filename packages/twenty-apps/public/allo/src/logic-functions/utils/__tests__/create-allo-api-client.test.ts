import { describe, expect, it, vi } from 'vitest';

import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';
import { AlloUnreachableError } from 'src/logic-functions/utils/allo-unreachable-error.util';
import { createAlloApiClient } from 'src/logic-functions/utils/create-allo-api-client.util';

const API_KEY = 'ak_live_test_key';

const jsonResponse = ({
  body,
  status = 200,
}: {
  body: unknown;
  status?: number;
}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const buildClient = (...responses: Response[]) => {
  const fetch = vi.fn<typeof globalThis.fetch>();

  for (const response of responses) {
    fetch.mockResolvedValueOnce(response);
  }

  return { fetch, client: createAlloApiClient({ apiKey: API_KEY, fetch }) };
};

describe('createAlloApiClient', () => {
  it('should send the key with the Api-Key scheme and read the data envelope', async () => {
    const { fetch, client } = buildClient(
      jsonResponse({
        body: {
          data: {
            api_key_id: 'api-1',
            scopes: ['WEBHOOKS_READ_WRITE'],
            team: { id: 'team-1', name: 'Acme Sales' },
          },
        },
      }),
    );

    await expect(client.getApiKeyInfo()).resolves.toEqual({
      scopes: ['WEBHOOKS_READ_WRITE'],
      team: { id: 'team-1', name: 'Acme Sales' },
    });

    const [url, init] = fetch.mock.calls[0];
    const headers = new Headers(init?.headers);

    expect(url).toBe('https://api.withallo.com/v2/api/me');
    expect(headers.get('Authorization')).toBe(`Api-Key ${API_KEY}`);
  });

  it('should surface the Allo error code without the key', async () => {
    const { client } = buildClient(
      jsonResponse({
        body: {
          error: {
            type: 'permission_error',
            code: 'API_KEY_INSUFFICIENT_SCOPE',
            message: 'This API key lacks a scope.',
            retryable: false,
          },
        },
        status: 403,
      }),
    );

    const error = await client.getApiKeyInfo().catch((caught) => caught);

    expect(error).toBeInstanceOf(AlloApiError);
    expect(error).toMatchObject({
      status: 403,
      code: 'API_KEY_INSUFFICIENT_SCOPE',
    });
    expect(error.message).not.toContain(API_KEY);
  });

  it('should read a success body that is not JSON as an unexpected response', async () => {
    const { client } = buildClient(new Response('<html>', { status: 200 }));

    const error = await client.getApiKeyInfo().catch((caught) => caught);

    expect(error).not.toBeInstanceOf(AlloUnreachableError);
    expect(error.message).toBe(
      'Allo GET /v2/api/me returned an unexpected response',
    );
  });

  it('should report a body cut off while reading as unreachable', async () => {
    const response = new Response('{"data": []}', { status: 200 });

    vi.spyOn(response, 'json').mockRejectedValueOnce(
      new DOMException(
        'The operation was aborted due to timeout',
        'TimeoutError',
      ),
    );

    const { client } = buildClient(response);

    const error = await client.getApiKeyInfo().catch((caught) => caught);

    expect(error).toBeInstanceOf(AlloUnreachableError);
    expect(error.message).not.toContain(API_KEY);
  });

  it('should report a request that never reached Allo as unreachable', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new TypeError('fetch failed'));
    const client = createAlloApiClient({ apiKey: API_KEY, fetch });

    const error = await client.getApiKeyInfo().catch((caught) => caught);

    expect(error).toBeInstanceOf(AlloUnreachableError);
    expect(error.message).not.toContain(API_KEY);
  });
});
