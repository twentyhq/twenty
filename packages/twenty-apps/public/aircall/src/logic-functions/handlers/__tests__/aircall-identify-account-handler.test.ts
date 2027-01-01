import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallIdentifyAccountHandler } from 'src/logic-functions/handlers/aircall-identify-account-handler';

const API_KEY = 'test-api-id:test-api-token';

const fetchMock = vi.fn<typeof fetch>();

const identify = (accessToken: string = API_KEY) =>
  aircallIdentifyAccountHandler({ accessToken });

describe('aircallIdentifyAccountHandler', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should name the connection after the Aircall company', async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        company: { name: 'Acme Inc.', users_count: 146, numbers_count: 28 },
      }),
    );

    await expect(identify()).resolves.toEqual({
      externalAccountId: null,
      handle: 'Acme Inc.',
      name: 'Acme Inc.',
    });
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
      'https://api.aircall.io/v1/company',
      {
        method: 'GET',
        headers: {
          Authorization: 'Basic dGVzdC1hcGktaWQ6dGVzdC1hcGktdG9rZW4=',
        },
        signal: expect.any(AbortSignal),
      },
    );
  });

  it.each([
    { name: 'only the token', accessToken: 'test-api-token' },
    { name: 'no token', accessToken: 'test-api-id:' },
    { name: 'a space', accessToken: 'test-api-id: test-api-token' },
    { name: 'three parts', accessToken: 'https://test-api-id:token' },
  ])(
    'should explain the format without calling Aircall for a key with $name',
    async ({ accessToken }) => {
      await expect(identify(accessToken)).rejects.toThrow('API_ID:API_TOKEN');
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([401, 403])(
    'should say Aircall rejected the key on HTTP %i',
    async (status) => {
      fetchMock.mockResolvedValue(
        Response.json({ message: 'Forbidden' }, { status }),
      );

      await expect(identify()).rejects.toThrow('Aircall rejected this API key');
    },
  );

  it.each([
    {
      name: 'an outage',
      respond: async () => new Response(null, { status: 503 }),
    },
    {
      name: 'a request that never reached Aircall',
      respond: async () => {
        throw new TypeError('fetch failed');
      },
    },
    {
      name: 'a body that is not JSON',
      respond: async () => new Response('<html>'),
    },
    {
      name: 'a body without a company',
      respond: async () => Response.json({}),
    },
  ])('should ask to try again after $name', async ({ respond }) => {
    fetchMock.mockImplementation(respond);

    await expect(identify()).rejects.toThrow('Try again in a moment');
  });
});
