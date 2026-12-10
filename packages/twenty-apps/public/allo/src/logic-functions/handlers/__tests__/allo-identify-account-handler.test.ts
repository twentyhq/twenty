import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alloIdentifyAccountHandler } from 'src/logic-functions/handlers/allo-identify-account-handler';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { AlloConnectionRefusedError } from 'src/logic-functions/types/allo-connection-refused-error';

const API_KEY = 'ak_live_test_key';
const FUNCTIONS_URL_VARIABLE = 'TWENTY_FUNCTIONS_URL';
const PLAIN_HTTP_URL = 'http://localhost:3000';
const TEAM_ID = 'team-1';
const TEAM_NAME = 'Acme Sales';
const READ_ONLY_SCOPE = 'CONVERSATIONS_READ';
const NO_PUBLIC_ADDRESS_MESSAGE =
  'This Twenty server has no valid public address, so Allo cannot send calls to it. Ask your Twenty administrator to set PUBLIC_DOMAIN_URL, or SERVER_URL on a server with a single workspace.';

const allo = { fake: createFakeAllo() };

const runIdentifyHandlerOrThrow = (accessToken: string = API_KEY) =>
  alloIdentifyAccountHandler({
    connectionProviderId: 'provider-1',
    connectionProviderName: 'allo',
    accessToken,
  });

describe('alloIdentifyAccountHandler', () => {
  beforeEach(() => {
    allo.fake = createFakeAllo();
    vi.stubGlobal('fetch', vi.fn(allo.fake.fetch));
    vi.stubEnv(FUNCTIONS_URL_VARIABLE, 'https://acme.withtwenty.com');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([
    {
      name: 'after the Allo team of the key',
      team: { id: TEAM_ID, name: TEAM_NAME },
      expected: {
        externalAccountId: TEAM_ID,
        handle: TEAM_NAME,
        name: TEAM_NAME,
      },
    },
    {
      name: 'by Twenty when the team has no name',
      team: { id: TEAM_ID },
      expected: { externalAccountId: TEAM_ID },
    },
    {
      name: 'without account matching when the key has no team',
      team: null,
      expected: { externalAccountId: null },
    },
  ])('should name the connection $name', async ({ team, expected }) => {
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: [READ_ONLY_SCOPE, 'WEBHOOKS_READ_WRITE'],
      team,
    });

    await expect(runIdentifyHandlerOrThrow()).resolves.toEqual(expected);
  });

  it('should ask for a key when none was pasted', async () => {
    await expect(runIdentifyHandlerOrThrow('')).rejects.toThrow(
      'Paste an Allo API key to connect Allo.',
    );
  });

  it('should refuse a key that cannot manage webhooks', async () => {
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: [READ_ONLY_SCOPE],
      team: { id: TEAM_ID, name: TEAM_NAME },
    });

    await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
      'lacks the WEBHOOKS_READ_WRITE scope',
    );
  });

  it('should explain a key Allo rejects without repeating it', async () => {
    const error = await runIdentifyHandlerOrThrow().catch(
      (caught: unknown) => caught,
    );

    expect(error).toEqual(
      new AlloConnectionRefusedError({
        message:
          'Allo rejected this API key. Check that you pasted the whole key and that it has not been revoked.',
      }),
    );
  });

  it('should report an Allo outage as something to retry', async () => {
    allo.fake.answer({
      method: 'GET',
      path: '/v2/api/me',
      respond: () => new Response(null, { status: 503 }),
    });

    await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
      'Try again in a moment',
    );
  });

  it.each([
    {
      name: 'Twenty has no public address',
      functionsUrl: '',
      expectedMessage: NO_PUBLIC_ADDRESS_MESSAGE,
    },
    {
      name: 'its public address is not a URL',
      functionsUrl: 'acme.withtwenty.com',
      expectedMessage: NO_PUBLIC_ADDRESS_MESSAGE,
    },
    {
      name: 'Allo could only deliver over plain HTTP',
      functionsUrl: PLAIN_HTTP_URL,
      expectedMessage: `Allo only sends webhooks over HTTPS, and this Twenty server is reached at ${PLAIN_HTTP_URL}. Serve Twenty over HTTPS, then connect Allo again.`,
    },
  ])(
    'should refuse the key before checking it when $name',
    async ({ functionsUrl, expectedMessage }) => {
      vi.stubEnv(FUNCTIONS_URL_VARIABLE, functionsUrl);
      vi.stubEnv('TWENTY_API_URL', '');

      await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
        expectedMessage,
      );
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
