import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alloIdentifyAccountHandler } from 'src/logic-functions/handlers/allo-identify-account-handler';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';

const API_KEY = 'ak_live_test_key';

const allo = { fake: createFakeAllo() };

const identify = (accessToken: string = API_KEY) =>
  alloIdentifyAccountHandler({
    connectionProviderId: 'provider-1',
    connectionProviderName: 'allo',
    accessToken,
  });

describe('alloIdentifyAccountHandler', () => {
  beforeEach(() => {
    allo.fake = createFakeAllo();
    vi.stubGlobal('fetch', vi.fn(allo.fake.fetch));
    vi.stubEnv('TWENTY_FUNCTIONS_URL', 'https://acme.withtwenty.com');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([
    {
      name: 'after the Allo team of the key',
      team: { id: 'team-1', name: 'Acme Sales' },
      expected: {
        externalAccountId: 'team-1',
        handle: 'Acme Sales',
        name: 'Acme Sales',
      },
    },
    {
      name: 'by Twenty when the team has no name',
      team: { id: 'team-1' },
      expected: { externalAccountId: 'team-1' },
    },
    {
      name: 'without account matching when the key has no team',
      team: null,
      expected: { externalAccountId: null },
    },
  ])('should name the connection $name', async ({ team, expected }) => {
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: ['CONVERSATIONS_READ', 'WEBHOOKS_READ_WRITE'],
      team,
    });

    await expect(identify()).resolves.toEqual(expected);
  });

  it('should ask for a key when none was pasted', async () => {
    await expect(identify('')).rejects.toThrow(
      'Paste an Allo API key to connect Allo.',
    );
  });

  it('should refuse a key that cannot manage webhooks', async () => {
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: ['CONVERSATIONS_READ'],
      team: { id: 'team-1', name: 'Acme Sales' },
    });

    await expect(identify()).rejects.toThrow(
      'lacks the WEBHOOKS_READ_WRITE scope',
    );
  });

  it('should explain a key Allo rejects without repeating it', async () => {
    const error = await identify().catch((caught: unknown) => caught);

    expect(error).toEqual(
      new Error(
        'Allo rejected this API key. Check that you pasted the whole key and that it has not been revoked.',
      ),
    );
  });

  it('should report an Allo outage as something to retry', async () => {
    allo.fake.answer({
      method: 'GET',
      path: '/v2/api/me',
      respond: () => new Response(null, { status: 503 }),
    });

    await expect(identify()).rejects.toThrow('Try again in a moment');
  });

  it.each([
    {
      name: 'Twenty has no public address',
      functionsUrl: '',
      expectedMessage:
        'This Twenty server does not know its public address, so Allo cannot send calls to it. Ask your Twenty administrator to set SERVER_URL.',
    },
    {
      name: 'Allo could only deliver over plain HTTP',
      functionsUrl: 'http://localhost:3000',
      expectedMessage:
        'Allo only sends webhooks over HTTPS, and this Twenty server is reached at http://localhost:3000. Serve Twenty over HTTPS, then connect Allo again.',
    },
  ])(
    'should refuse the key before checking it when $name',
    async ({ functionsUrl, expectedMessage }) => {
      vi.stubEnv('TWENTY_FUNCTIONS_URL', functionsUrl);
      vi.stubEnv('TWENTY_API_URL', '');

      await expect(identify()).rejects.toThrow(expectedMessage);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
