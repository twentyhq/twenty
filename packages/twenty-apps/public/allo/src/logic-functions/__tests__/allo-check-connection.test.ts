import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER } from 'src/constants/universal-identifiers';
import { alloCheckConnectionHandler } from 'src/logic-functions/allo-check-connection';
import {
  createFakeAllo,
  type FakeAlloWebhook,
} from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const SERVER_ROUTES_URL_VARIABLE = 'TWENTY_SERVER_ROUTES_URL';
const SERVER_ROUTES_URL =
  'https://api.twenty.com/webhooks/server/registration-1';
const WEBHOOK_URL = `${SERVER_ROUTES_URL}/${ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}?connectionId=${CONNECTION_ID}`;
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const CLAIM_KEY = `allo-connection:${CONNECTION_ID}`;
const STORED_WEBHOOK: FakeAlloWebhook = {
  id: 'ep_stored',
  url: WEBHOOK_URL,
  enabled: true,
  signing_secret: 'whsec_stored',
};
const WEBHOOKS_PATH = '/v2/api/webhooks';
const UNAUTHORIZED_STATUS = 401;
const UNAVAILABLE_STATUS = 503;

const allo = { fake: createFakeAllo() };

const checkConnectionOrThrow = () =>
  alloCheckConnectionHandler({ connectedAccountId: CONNECTION_ID });

const useAlloWebhooks = (webhooks: FakeAlloWebhook[]) => {
  allo.fake = createFakeAllo();
  allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
  allo.fake.addWebhooks(webhooks);
  vi.stubGlobal('fetch', allo.fake.fetch);
};

const failListingWebhooks = (status: number) =>
  allo.fake.answer({
    method: 'GET',
    path: WEBHOOKS_PATH,
    respond: () => Response.json({ error: { code: 'X' } }, { status }),
  });

const failUpdatingWebhook = (status: number) =>
  allo.fake.answer({
    method: 'PUT',
    path: `${WEBHOOKS_PATH}/${STORED_WEBHOOK.id}`,
    respond: () => Response.json({ error: { code: 'X' } }, { status }),
  });

describe('alloCheckConnectionHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: STORED_WEBHOOK.id,
      signingSecret: 'whsec_stored',
    });
    fakeLogicFunctionSdk.serverClaims.add(CLAIM_KEY);
    useAlloWebhooks([STORED_WEBHOOK]);
    vi.stubEnv(SERVER_ROUTES_URL_VARIABLE, SERVER_ROUTES_URL);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should report nothing when Allo still sends calls to Twenty', async () => {
    await expect(checkConnectionOrThrow()).resolves.toEqual({ status: 'OK' });
  });

  it('should add the answer topic to a webhook made before answers were sent', async () => {
    useAlloWebhooks([{ ...STORED_WEBHOOK, topics: ['call.completed'] }]);

    await expect(checkConnectionOrThrow()).resolves.toEqual({ status: 'OK' });
    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({
        id: STORED_WEBHOOK.id,
        topics: ['call.completed', 'call.answered', 'summary.updated'],
      }),
    ]);
  });

  it('should add the summary topic to a webhook made before summary edits were sent', async () => {
    useAlloWebhooks([
      { ...STORED_WEBHOOK, topics: ['call.completed', 'call.answered'] },
    ]);

    await expect(checkConnectionOrThrow()).resolves.toEqual({ status: 'OK' });
    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({
        topics: ['call.completed', 'call.answered', 'summary.updated'],
      }),
    ]);
  });

  it('should warn when Allo cannot add the missing topics', async () => {
    useAlloWebhooks([{ ...STORED_WEBHOOK, topics: ['call.completed'] }]);
    failUpdatingWebhook(UNAVAILABLE_STATUS);

    await expect(checkConnectionOrThrow()).resolves.toMatchObject({
      status: 'WARNING',
      title: 'Calls arrive from Allo without answer times or summary edits',
    });
  });

  it('should flag the connection when Allo rejects the key while adding the missing topics', async () => {
    useAlloWebhooks([{ ...STORED_WEBHOOK, topics: ['call.completed'] }]);
    failUpdatingWebhook(UNAUTHORIZED_STATUS);

    await expect(checkConnectionOrThrow()).resolves.toMatchObject({
      status: 'ERROR',
      title: 'Allo rejected the API key',
    });
    expect(fakeLogicFunctionSdk.authFailureReports).toEqual([
      expect.objectContaining({ connectionId: CONNECTION_ID }),
    ]);
  });

  it.each([
    {
      missing: 'no webhook is stored yet',
      forget: () => fakeLogicFunctionSdk.values.delete(REGISTRATION_KEY),
    },
    {
      missing: 'the connection is not claimed yet',
      forget: () => fakeLogicFunctionSdk.serverClaims.delete(CLAIM_KEY),
    },
  ])('should warn without calling Allo when $missing', async ({ forget }) => {
    const fetchSpy = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetchSpy);
    forget();

    await expect(checkConnectionOrThrow()).resolves.toMatchObject({
      status: 'WARNING',
      title: 'Calls from Allo do not reach Twenty yet',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each([
    { reason: 'was deleted in Allo', webhooks: [] },
    {
      reason: 'was turned off in Allo',
      webhooks: [{ ...STORED_WEBHOOK, enabled: false }],
    },
    {
      reason: 'no longer includes finished calls',
      webhooks: [{ ...STORED_WEBHOOK, topics: ['sms.received'] }],
    },
    {
      reason: 'points at another address',
      webhooks: [
        {
          ...STORED_WEBHOOK,
          url: `https://old.twenty.com/webhooks/server/registration-1/allo?connectionId=${CONNECTION_ID}`,
        },
      ],
    },
  ])(
    'should report an error when the stored webhook $reason',
    async ({ webhooks }) => {
      useAlloWebhooks(webhooks);

      await expect(checkConnectionOrThrow()).resolves.toMatchObject({
        status: 'ERROR',
        title: 'Allo stopped sending calls to Twenty',
      });
    },
  );

  it('should report an error when only another webhook of the connection still works', async () => {
    useAlloWebhooks([{ ...STORED_WEBHOOK, id: 'ep_not_stored' }]);

    await expect(checkConnectionOrThrow()).resolves.toMatchObject({
      status: 'ERROR',
    });
  });

  it('should flag the connection and ask for a new key when Allo refuses the API key', async () => {
    failListingWebhooks(UNAUTHORIZED_STATUS);

    await expect(checkConnectionOrThrow()).resolves.toMatchObject({
      status: 'ERROR',
      title: 'Allo rejected the API key',
    });

    expect(fakeLogicFunctionSdk.authFailureReports).toEqual([
      expect.objectContaining({ connectionId: CONNECTION_ID }),
    ]);
  });

  it('should fail when the rejected key cannot be reported', async () => {
    failListingWebhooks(UNAUTHORIZED_STATUS);
    fakeLogicFunctionSdk.breakAuthFailureReporting(
      new Error('reportConnectionAuthFailure() failed: HTTP 503'),
    );

    await expect(checkConnectionOrThrow()).rejects.toThrow(
      'reporting the rejected key',
    );
  });

  it('should fail without flagging the connection when Allo is unavailable', async () => {
    failListingWebhooks(UNAVAILABLE_STATUS);

    await expect(checkConnectionOrThrow()).rejects.toThrow();

    expect(fakeLogicFunctionSdk.authFailureReports).toEqual([]);
  });
});
