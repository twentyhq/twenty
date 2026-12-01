import { afterEach, describe, expect, it, vi } from 'vitest';

import { TwentyRequestError } from '../../errors/TwentyRequestError';
import { requestJson } from '../requestJson';

const url = 'https://acme.twenty.com/graphql';

const stubResponse = (response: Response) =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));

describe('requestJson', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports a network failure with status 0', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));

    await expect(requestJson(url)).rejects.toMatchObject({
      status: 0,
      message: 'Could not reach Twenty. Check the URL and your connection.',
    });
  });

  it('keeps the OAuth error of a failed response', async () => {
    stubResponse(
      new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 }),
    );

    const error = await requestJson(url).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(TwentyRequestError);
    expect(error).toMatchObject({ status: 400, oauthError: 'invalid_grant' });
  });

  it('uses the GraphQL message of a failed response', async () => {
    stubResponse(
      new Response(
        JSON.stringify({
          errors: [
            {
              message: 'Forbidden resource',
              extensions: { userFriendlyMessage: 'You cannot do this.' },
            },
          ],
        }),
        { status: 403 },
      ),
    );

    await expect(requestJson(url)).rejects.toMatchObject({
      status: 403,
      message: 'You cannot do this.',
    });
  });

  it('falls back to the status without a readable body', async () => {
    stubResponse(new Response('Bad gateway', { status: 502 }));

    await expect(requestJson(url)).rejects.toMatchObject({
      status: 502,
      message: 'Twenty returned an error (502).',
      oauthError: undefined,
    });
  });

  it('rejects a successful response that is not JSON', async () => {
    stubResponse(new Response('<html></html>', { status: 200 }));

    await expect(requestJson(url)).rejects.toThrow(
      'Twenty returned an invalid response.',
    );
  });
});
