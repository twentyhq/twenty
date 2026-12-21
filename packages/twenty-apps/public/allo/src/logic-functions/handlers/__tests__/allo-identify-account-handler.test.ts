import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alloIdentifyAccountHandler } from 'src/logic-functions/handlers/allo-identify-account-handler';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AlloConnectionRefusedError } from 'src/logic-functions/types/allo-connection-refused-error';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const API_KEY = 'ak_live_test_key';
const SERVER_ROUTES_URL_VARIABLE = 'TWENTY_SERVER_ROUTES_URL';
const PLAIN_HTTP_URL = 'http://localhost:3000';
const TEAM_ID = 'team-1';
const TEAM_NAME = 'Acme Sales';
const READ_ONLY_SCOPE = 'CONVERSATIONS_READ';
const CRM_SCOPES = ['CRM_READ', 'CRM_WRITE'];
const NO_WEBHOOK_ADDRESS_MESSAGE =
  'This Twenty server gives the Allo app no webhook address, so Allo cannot send calls to it. Ask your Twenty administrator to claim the Allo app and install it on its owner workspace.';

const allo = { fake: createFakeAllo() };

const runIdentifyHandlerOrThrow = (accessToken: string = API_KEY) =>
  alloIdentifyAccountHandler({
    connectionProviderId: 'provider-1',
    connectionProviderName: 'allo',
    accessToken,
  });

describe('alloIdentifyAccountHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    allo.fake = createFakeAllo();
    vi.stubGlobal('fetch', vi.fn(allo.fake.fetch));
    vi.stubEnv(
      SERVER_ROUTES_URL_VARIABLE,
      'https://api.twenty.com/webhooks/server/registration-1',
    );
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
      scopes: [READ_ONLY_SCOPE, 'WEBHOOKS_READ_WRITE', ...CRM_SCOPES],
      team,
    });

    await expect(runIdentifyHandlerOrThrow()).resolves.toEqual(expected);
  });

  it('should refuse a key of another Allo team than the connected one', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-1',
      accessToken: 'ak_live_other_key',
      externalAccountId: 'team-2',
    });
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: [READ_ONLY_SCOPE, 'WEBHOOKS_READ_WRITE', ...CRM_SCOPES],
      team: { id: TEAM_ID, name: TEAM_NAME },
    });

    await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
      'This workspace is already connected to another Allo team (Allo connection-1). Remove that connection first, or paste a key of the same team.',
    );
  });

  it('should accept another key of the Allo team already connected', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-1',
      accessToken: 'ak_live_other_key',
      externalAccountId: TEAM_ID,
    });
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: [READ_ONLY_SCOPE, 'WEBHOOKS_READ_WRITE', ...CRM_SCOPES],
      team: { id: TEAM_ID, name: TEAM_NAME },
    });

    await expect(runIdentifyHandlerOrThrow()).resolves.toEqual(
      expect.objectContaining({ externalAccountId: TEAM_ID }),
    );
  });

  it('should ask to try again when the Allo connections cannot be checked', async () => {
    fakeLogicFunctionSdk.breakListConnections(
      new Error('Twenty is unavailable'),
    );
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: [READ_ONLY_SCOPE, 'WEBHOOKS_READ_WRITE', ...CRM_SCOPES],
      team: { id: TEAM_ID, name: TEAM_NAME },
    });

    await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
      'Could not check the Allo connections of this workspace (Twenty is unavailable). Try again in a moment.',
    );
  });

  it('should ask for a key when none was pasted', async () => {
    await expect(runIdentifyHandlerOrThrow('')).rejects.toThrow(
      'Paste an Allo API key to connect Allo.',
    );
  });

  it('should refuse a key that cannot read conversations', async () => {
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: ['WEBHOOKS_READ_WRITE', ...CRM_SCOPES],
      team: { id: TEAM_ID, name: TEAM_NAME },
    });

    await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
      'lacks the CONVERSATIONS_READ scope',
    );
  });

  it('should refuse a key that cannot manage webhooks', async () => {
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: [READ_ONLY_SCOPE, ...CRM_SCOPES],
      team: { id: TEAM_ID, name: TEAM_NAME },
    });

    await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
      'lacks the WEBHOOKS_READ_WRITE scope',
    );
  });

  it('should refuse a key that cannot save contacts', async () => {
    allo.fake.addApiKey({
      apiKey: API_KEY,
      scopes: [READ_ONLY_SCOPE, 'WEBHOOKS_READ_WRITE'],
      team: { id: TEAM_ID, name: TEAM_NAME },
    });

    await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
      'lacks the CRM_READ and CRM_WRITE scope',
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
      name: 'Twenty gives the app no webhook address',
      serverRoutesUrl: '',
      expectedMessage: NO_WEBHOOK_ADDRESS_MESSAGE,
    },
    {
      name: 'the webhook address is not a URL',
      serverRoutesUrl: 'api.twenty.com',
      expectedMessage: NO_WEBHOOK_ADDRESS_MESSAGE,
    },
    {
      name: 'Allo could only deliver over plain HTTP',
      serverRoutesUrl: `${PLAIN_HTTP_URL}/webhooks/server/registration-1`,
      expectedMessage: `Allo only sends webhooks over HTTPS, and this Twenty server is reached at ${PLAIN_HTTP_URL}. Serve Twenty over HTTPS, then connect Allo again.`,
    },
  ])(
    'should refuse the key before checking it when $name',
    async ({ serverRoutesUrl, expectedMessage }) => {
      vi.stubEnv(SERVER_ROUTES_URL_VARIABLE, serverRoutesUrl);

      await expect(runIdentifyHandlerOrThrow()).rejects.toThrow(
        expectedMessage,
      );
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
