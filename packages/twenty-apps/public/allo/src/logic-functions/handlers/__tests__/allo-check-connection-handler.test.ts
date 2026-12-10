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

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const APPLICATION_ID = 'b6f1c0de-5a4e-4c2b-9d8f-7e6a5b4c3d21';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;
const WEBHOOK_URL = `https://acme.withtwenty.com/webhook/allo?connectionId=${CONNECTION_ID}`;
const RECONNECT_ACTION = {
  label: 'Reconnect',
  location: `/settings/applications/${APPLICATION_ID}/connect/allo?reconnectingConnectedAccountId=${CONNECTION_ID}`,
};

const allo = { fake: createFakeAllo() };

const check = () =>
  alloCheckConnectionHandler({
    connectionProviderId: 'provider-1',
    connectionProviderName: 'allo',
    connectedAccountId: CONNECTION_ID,
  });

const registerWebhook = ({ enabled }: { enabled: boolean }) => {
  fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
    webhookId: 'ep_1',
    signingSecret: 'whsec_1',
  });
  allo.fake.addWebhooks([
    { id: 'ep_1', url: WEBHOOK_URL, enabled, signing_secret: 'whsec_1' },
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
    vi.stubEnv('APPLICATION_ID', APPLICATION_ID);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('should say Allo is still being set up while nothing is registered', async () => {
    await expect(check()).resolves.toEqual({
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

    await expect(check()).resolves.toEqual({
      status: 'ERROR',
      title: 'Allo is not sending calls to Twenty',
      description:
        'Twenty could not set up Allo to send it calls. Reconnect with the same API key to try again.',
      action: RECONNECT_ACTION,
    });
  });

  it('should be OK when the registered webhook is there and enabled', async () => {
    registerWebhook({ enabled: true });

    await expect(check()).resolves.toEqual({ status: 'OK' });
  });

  it('should report a webhook Allo disabled', async () => {
    registerWebhook({ enabled: false });

    await expect(check()).resolves.toEqual({
      status: 'ERROR',
      title: 'Allo stopped sending calls to Twenty',
      description:
        'Allo turned off the link to Twenty after failing to reach it for 5 days. Reconnect with the same API key to turn it back on.',
      action: RECONNECT_ACTION,
    });
  });

  it('should report a webhook deleted in Allo', async () => {
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: 'ep_1',
      signingSecret: 'whsec_1',
    });

    await expect(check()).resolves.toEqual({
      status: 'ERROR',
      title: 'Allo is not sending calls to Twenty',
      description:
        'The link that sends calls to Twenty was deleted in Allo. Reconnect with the same API key to restore it.',
      action: RECONNECT_ACTION,
    });
  });

  it('should report a key Allo refuses without repeating it', async () => {
    registerWebhook({ enabled: true });
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: 'ak_live_revoked_key',
    });

    const result = await check();

    expect(result).toEqual({
      status: 'ERROR',
      title: 'This Allo API key no longer works',
      description:
        'Allo refused the key, so calls are not logged. Create a key with the WEBHOOKS_READ_WRITE scope in Allo under Settings, API, then reconnect with it.',
      action: RECONNECT_ACTION,
    });
    expect(JSON.stringify(result)).not.toContain('ak_live');
  });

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

      await expect(check()).rejects.toThrow(expectedMessage);
    },
  );

  it('should throw when Twenty cannot read the connection', async () => {
    registerWebhook({ enabled: true });
    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: new AppConnectionAuthFailedError(CONNECTION_ID),
    });

    await expect(check()).rejects.toBeInstanceOf(AppConnectionAuthFailedError);
  });

  it('should leave out the action when the runtime gives no application id', async () => {
    vi.stubEnv('APPLICATION_ID', '');
    fakeLogicFunctionSdk.values.set(FAILURE_KEY, true);

    const result = await check();

    expect(result).toMatchObject({ status: 'ERROR' });
    expect(result).not.toHaveProperty('action');
  });
});
