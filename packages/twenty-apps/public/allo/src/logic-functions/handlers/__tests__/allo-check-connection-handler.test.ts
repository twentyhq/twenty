import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppConnectionAuthFailedError } from 'twenty-sdk/logic-function';

import { alloCheckConnectionHandler } from 'src/logic-functions/handlers/allo-check-connection-handler';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const API_KEY_PREFIX = 'ak_live';
const API_KEY = `${API_KEY_PREFIX}_test_key`;
const APPLICATION_ID_VARIABLE = 'APPLICATION_ID';
const NOT_SENDING_CALLS_TITLE = 'Allo is not sending calls to Twenty';
const REGISTRATION = { webhookId: 'ep_1', signingSecret: 'whsec_1' };
const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const APPLICATION_ID = 'b6f1c0de-5a4e-4c2b-9d8f-7e6a5b4c3d21';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;
const FUNCTIONS_URL_VARIABLE = 'TWENTY_FUNCTIONS_URL';
const FUNCTIONS_URL = 'https://acme.withtwenty.com';
const WEBHOOK_URL = `${FUNCTIONS_URL}/webhook/allo?connectionId=${CONNECTION_ID}`;
const RECONNECT_ACTION = {
  label: 'Reconnect',
  location: `/settings/applications/${APPLICATION_ID}/connect/allo?reconnectingConnectedAccountId=${CONNECTION_ID}`,
};

const allo = { fake: createFakeAllo() };

const runCheckHandlerOrThrow = () =>
  alloCheckConnectionHandler({
    connectionProviderId: 'provider-1',
    connectionProviderName: 'allo',
    connectedAccountId: CONNECTION_ID,
  });

const registerWebhook = ({ enabled }: { enabled: boolean }) => {
  fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, REGISTRATION);
  allo.fake.addWebhooks([
    {
      id: REGISTRATION.webhookId,
      url: WEBHOOK_URL,
      enabled,
      signing_secret: REGISTRATION.signingSecret,
    },
  ]);
};

describe('alloCheckConnectionHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', vi.fn(allo.fake.fetch));
    vi.stubEnv(APPLICATION_ID_VARIABLE, APPLICATION_ID);
    vi.stubEnv(FUNCTIONS_URL_VARIABLE, FUNCTIONS_URL);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('should say Allo is still being set up while nothing is registered', async () => {
    await expect(runCheckHandlerOrThrow()).resolves.toEqual({
      status: 'INFO',
      title: 'Allo is still being set up',
      description:
        'Calls start arriving once setup finishes. If this message is still here after a minute, reconnect with the same API key.',
      action: RECONNECT_ACTION,
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('should say Allo is not sending calls when setting it up failed for good', async () => {
    fakeLogicFunctionSdk.values.set(FAILURE_KEY, true);

    await expect(runCheckHandlerOrThrow()).resolves.toEqual({
      status: 'ERROR',
      title: NOT_SENDING_CALLS_TITLE,
      description:
        'Twenty could not set up Allo to send it calls. Reconnect with the same API key to try again.',
      action: RECONNECT_ACTION,
    });
  });

  it('should be OK when the registered webhook is there and enabled', async () => {
    registerWebhook({ enabled: true });

    await expect(runCheckHandlerOrThrow()).resolves.toEqual({ status: 'OK' });
  });

  it('should report a webhook Allo disabled', async () => {
    registerWebhook({ enabled: false });

    await expect(runCheckHandlerOrThrow()).resolves.toEqual({
      status: 'ERROR',
      title: 'Allo stopped sending calls to Twenty',
      description:
        'Allo turned off the link to Twenty after failing to reach it for 5 days. Reconnect with the same API key to turn it back on.',
      action: RECONNECT_ACTION,
    });
  });

  it('should report a webhook deleted in Allo', async () => {
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, REGISTRATION);

    await expect(runCheckHandlerOrThrow()).resolves.toEqual({
      status: 'ERROR',
      title: NOT_SENDING_CALLS_TITLE,
      description:
        'The link that sends calls to Twenty was deleted in Allo. Reconnect with the same API key to restore it.',
      action: RECONNECT_ACTION,
    });
  });

  it('should report a webhook that no longer sends finished calls', async () => {
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, REGISTRATION);
    allo.fake.addWebhooks([
      {
        id: REGISTRATION.webhookId,
        url: WEBHOOK_URL,
        topics: ['sms.received'],
        enabled: true,
        signing_secret: REGISTRATION.signingSecret,
      },
    ]);

    await expect(runCheckHandlerOrThrow()).resolves.toEqual({
      status: 'ERROR',
      title: NOT_SENDING_CALLS_TITLE,
      description:
        'The link to Twenty in Allo no longer includes finished calls. Reconnect with the same API key to fix it.',
      action: RECONNECT_ACTION,
    });
  });

  it('should report a webhook that still points at an old Twenty address', async () => {
    registerWebhook({ enabled: true });
    vi.stubEnv(FUNCTIONS_URL_VARIABLE, 'https://crm.acme.com');

    await expect(runCheckHandlerOrThrow()).resolves.toEqual({
      status: 'ERROR',
      title: NOT_SENDING_CALLS_TITLE,
      description:
        'The address of this Twenty server changed, so Allo still sends calls to the old one. Reconnect with the same API key to point Allo at the new address.',
      action: RECONNECT_ACTION,
    });
  });

  it.each([
    {
      name: 'Allo answers 401',
      breakKey: () =>
        fakeLogicFunctionSdk.setConnection({
          id: CONNECTION_ID,
          accessToken: `${API_KEY_PREFIX}_revoked_key`,
        }),
    },
    {
      name: 'Allo answers 403',
      breakKey: () =>
        allo.fake.answer({
          method: 'GET',
          path: '/v2/api/webhooks',
          respond: () =>
            Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }),
        }),
    },
    {
      name: 'Twenty flagged the connection',
      breakKey: () =>
        fakeLogicFunctionSdk.breakConnection({
          id: CONNECTION_ID,
          error: new AppConnectionAuthFailedError(CONNECTION_ID),
        }),
    },
  ])(
    'should report a rejected key without repeating it when $name',
    async ({ breakKey }) => {
      registerWebhook({ enabled: true });
      breakKey();

      const result = await runCheckHandlerOrThrow();

      expect(result).toEqual({
        status: 'ERROR',
        title: 'This Allo API key no longer works',
        description:
          'Allo refused the key, so calls are not logged. Create a key with the WEBHOOKS_READ_WRITE scope in Allo under Settings, API, then reconnect with it.',
        action: RECONNECT_ACTION,
      });
      expect(JSON.stringify(result)).not.toContain(API_KEY_PREFIX);
    },
  );

  it.each([
    {
      name: 'a network failure',
      respond: () => Promise.reject(new TypeError('fetch failed')),
      expectedMessage: 'could not be reached',
    },
    {
      name: 'a rate limit',
      respond: () => new Response(null, { status: 429 }),
      expectedMessage: 'HTTP 429',
    },
    {
      name: 'an Allo outage',
      respond: () => new Response(null, { status: 503 }),
      expectedMessage: 'HTTP 503',
    },
  ])(
    'should throw rather than guess after $name',
    async ({ respond, expectedMessage }) => {
      registerWebhook({ enabled: true });
      allo.fake.answer({ method: 'GET', path: '/v2/api/webhooks', respond });

      await expect(runCheckHandlerOrThrow()).rejects.toThrow(expectedMessage);
    },
  );

  it('should throw when Twenty cannot read the connection', async () => {
    registerWebhook({ enabled: true });
    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: new Error('connection service unavailable'),
    });

    await expect(runCheckHandlerOrThrow()).rejects.toThrow(
      'reading the connection failed',
    );
  });

  it('should leave out the action when the runtime gives no application id', async () => {
    vi.stubEnv(APPLICATION_ID_VARIABLE, '');
    fakeLogicFunctionSdk.values.set(FAILURE_KEY, true);

    const result = await runCheckHandlerOrThrow();

    expect(result).toMatchObject({ status: 'ERROR' });
    expect(result).not.toHaveProperty('action');
  });
});
