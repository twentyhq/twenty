import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AppConnectionAuthFailedError,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';

import {
  alloRegisterConnectionFailureHandler,
  alloRegisterConnectionHandler,
} from 'src/logic-functions/handlers/allo-register-connection-handler';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AlloApiError } from 'src/logic-functions/utils/allo-api-error.util';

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
const OTHER_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const FUNCTIONS_URL = 'https://acme.withtwenty.com';
const WEBHOOK_URL = `${FUNCTIONS_URL}/webhook/allo?connectionId=${CONNECTION_ID}`;
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;
const CREATED_REGISTRATION = {
  webhookId: 'ep_created_1',
  signingSecret: 'whsec_created_1',
};

const allo = { fake: createFakeAllo() };

const register = (connectedAccountId: string = CONNECTION_ID) =>
  alloRegisterConnectionHandler({
    connectionProviderId: 'provider-1',
    connectionProviderName: 'allo',
    connectedAccountId,
  });

const registerError = () => register().catch((error: unknown) => error);

const failCreatingWebhooks = (status: number) =>
  allo.fake.answer({
    method: 'POST',
    path: '/v2/api/webhooks',
    respond: () => Response.json({ error: { code: 'X' } }, { status }),
  });

describe('alloRegisterConnectionHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);
    vi.stubEnv('TWENTY_FUNCTIONS_URL', FUNCTIONS_URL);
    vi.stubEnv('TWENTY_API_URL', 'https://api.twenty.com');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should create a call.completed webhook that names the connection and store its secret', async () => {
    await expect(register()).resolves.toEqual({ webhookId: 'ep_created_1' });
    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({
        url: WEBHOOK_URL,
        topics: ['call.completed'],
      }),
    ]);
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
  });

  it('should clear a recorded registration failure', async () => {
    fakeLogicFunctionSdk.values.set(FAILURE_KEY, true);

    await register();

    expect(fakeLogicFunctionSdk.values.has(FAILURE_KEY)).toBe(false);
  });

  it('should serve the webhook under /s on the API url when Twenty gives no functions url', async () => {
    vi.stubEnv('TWENTY_FUNCTIONS_URL', '');
    vi.stubEnv('TWENTY_API_URL', 'https://twenty.acme.com/');

    await register();

    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({
        url: `https://twenty.acme.com/s/webhook/allo?connectionId=${CONNECTION_ID}`,
      }),
    ]);
  });

  it('should fail before calling Allo when no Twenty url is known', async () => {
    vi.stubEnv('TWENTY_FUNCTIONS_URL', '');
    vi.stubEnv('TWENTY_API_URL', '');

    await expect(register()).rejects.toThrow(
      'TWENTY_FUNCTIONS_URL or TWENTY_API_URL',
    );
    expect(allo.fake.listWebhooks()).toEqual([]);
  });

  it('should refuse a payload without a connection id', async () => {
    await expect(register('')).rejects.toThrow('requires a connectedAccountId');
  });

  it('should adopt the webhook of a run that failed to store it instead of creating a second one', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: REGISTRATION_KEY,
      error: new Error('key-value store unavailable'),
    });

    await expect(register()).rejects.toThrow('key-value store unavailable');

    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });

    await expect(register()).resolves.toEqual({ webhookId: 'ep_created_1' });
    expect(allo.fake.listWebhooks()).toHaveLength(1);
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
  });

  it('should keep the stored webhook on reconnect and read its secret from Allo again', async () => {
    allo.fake.addWebhooks([
      {
        id: 'ep_other_reusable',
        url: WEBHOOK_URL,
        enabled: true,
        signing_secret: 'whsec_other_reusable',
      },
      {
        id: 'ep_stored',
        url: WEBHOOK_URL,
        enabled: true,
        signing_secret: 'whsec_rotated_in_allo',
      },
    ]);
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: 'ep_stored',
      signingSecret: 'whsec_stored',
    });

    await expect(register()).resolves.toEqual({ webhookId: 'ep_stored' });
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual({
      webhookId: 'ep_stored',
      signingSecret: 'whsec_rotated_in_allo',
    });
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual(['ep_stored']);
  });

  it.each([
    {
      name: 'Allo does not return its secret',
      breakSecretRead: () => {},
    },
    {
      name: 'it is gone by the time its secret is read',
      breakSecretRead: () =>
        allo.fake.answer({
          method: 'GET',
          path: '/v2/api/webhooks/ep_listed',
          respond: () =>
            Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 }),
        }),
    },
  ])(
    'should create a new webhook when the listed one cannot be adopted because $name',
    async ({ breakSecretRead }) => {
      allo.fake.addWebhooks([
        {
          id: 'ep_listed',
          url: WEBHOOK_URL,
          enabled: true,
          signing_secret: null,
        },
      ]);
      breakSecretRead();

      await expect(register()).resolves.toEqual({
        webhookId: 'ep_created_1',
      });
      expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
        CREATED_REGISTRATION,
      );
    },
  );

  it('should replace a disabled or moved webhook and leave other connections alone', async () => {
    allo.fake.addWebhooks([
      {
        id: 'ep_disabled',
        url: WEBHOOK_URL,
        enabled: false,
        signing_secret: 'whsec_disabled',
      },
      {
        id: 'ep_old_domain',
        url: `https://old.example.com/s/webhook/allo?connectionId=${CONNECTION_ID}`,
        enabled: true,
        signing_secret: 'whsec_old_domain',
      },
      {
        id: 'ep_other_connection',
        url: `${FUNCTIONS_URL}/webhook/allo?connectionId=${OTHER_CONNECTION_ID}`,
        enabled: true,
        signing_secret: 'whsec_other',
      },
      {
        id: 'ep_manual',
        url: 'https://hooks.example.com/allo',
        enabled: true,
        signing_secret: 'whsec_manual',
      },
    ]);

    await expect(register()).resolves.toEqual({ webhookId: 'ep_created_1' });
    expect(
      allo.fake
        .listWebhooks()
        .map(({ id }) => id)
        .sort(),
    ).toEqual(['ep_created_1', 'ep_manual', 'ep_other_connection']);
  });

  it.each([
    { name: 'a rate limit', status: 429 },
    { name: 'an Allo outage', status: 503 },
  ])('should ask Twenty to retry after $name', async ({ status }) => {
    failCreatingWebhooks(status);

    await expect(registerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should ask Twenty to retry when Allo cannot be reached', async () => {
    allo.fake.answer({
      method: 'GET',
      path: '/v2/api/webhooks',
      respond: () => Promise.reject(new TypeError('fetch failed')),
    });

    await expect(registerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it.each([
    { name: 'a bad request', status: 400 },
    { name: 'a refusal', status: 403 },
  ])('should not retry $name from Allo', async ({ status }) => {
    failCreatingWebhooks(status);

    const error = await registerError();

    expect(error).toBeInstanceOf(AlloApiError);
    expect(error).not.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it.each([
    { name: 'reading', operation: 'get' as const },
    { name: 'storing', operation: 'set' as const },
  ])(
    'should retry a key-value store failure while $name the registration',
    async ({ operation }) => {
      fakeLogicFunctionSdk.breakKv({
        operation,
        key: REGISTRATION_KEY,
        error: new Error('key-value store unavailable'),
      });

      await expect(registerError()).resolves.toBeInstanceOf(
        RetryableLogicFunctionError,
      );
    },
  );

  it('should let Twenty flag a connection that needs a reconnect', async () => {
    const authFailure = new AppConnectionAuthFailedError(CONNECTION_ID);

    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: authFailure,
    });

    await expect(registerError()).resolves.toBe(authFailure);
  });

  it('should retry when Twenty cannot read the connection', async () => {
    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: new Error('connection service unavailable'),
    });

    await expect(registerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it.each([
    {
      name: 'its API key is cleared',
      disconnect: () =>
        fakeLogicFunctionSdk.setConnection({
          id: CONNECTION_ID,
          accessToken: null,
        }),
    },
    {
      name: 'it can no longer be read',
      disconnect: () => fakeLogicFunctionSdk.removeConnection(CONNECTION_ID),
    },
  ])(
    'should undo its registration and retry when the connection is disconnected meanwhile and $name',
    async ({ disconnect }) => {
      allo.fake.answer({
        method: 'POST',
        path: '/v2/api/webhooks',
        respond: () => {
          disconnect();

          return undefined;
        },
      });

      await expect(registerError()).resolves.toBeInstanceOf(
        RetryableLogicFunctionError,
      );
      expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
      expect(allo.fake.listWebhooks()).toEqual([]);
    },
  );

  it.each([
    { name: 'refuses', status: 403 },
    { name: 'is down', status: 503 },
  ])(
    'should keep a working registration when Allo $name deleting a stale webhook, naming the webhook but not its secret',
    async ({ status }) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      allo.fake.addWebhooks([
        {
          id: 'ep_disabled',
          url: WEBHOOK_URL,
          enabled: false,
          signing_secret: 'whsec_disabled',
        },
      ]);
      allo.fake.answer({
        method: 'DELETE',
        path: '/v2/api/webhooks/ep_disabled',
        respond: () => new Response(null, { status }),
      });

      await expect(register()).resolves.toEqual({
        webhookId: 'ep_created_1',
      });
      expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
        CREATED_REGISTRATION,
      );
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('ep_disabled'),
      );
      expect(JSON.stringify(warn.mock.calls)).not.toContain('whsec_');
    },
  );
});

describe('alloRegisterConnectionFailureHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
  });

  it.each([
    {
      name: 'record that Allo could not be set up for the connection',
      connectedAccountId: CONNECTION_ID,
      expectedValues: [[FAILURE_KEY, true]],
    },
    {
      name: 'do nothing for a payload with an empty connection id',
      connectedAccountId: '',
      expectedValues: [],
    },
  ])('should $name', async ({ connectedAccountId, expectedValues }) => {
    await alloRegisterConnectionFailureHandler({
      payload: {
        connectionProviderId: 'provider-1',
        connectionProviderName: 'allo',
        connectedAccountId,
      },
      error: { type: 'Error', message: 'boom' },
      job: { id: 'job-1', attemptsMade: 3 },
    });

    expect([...fakeLogicFunctionSdk.values]).toEqual(expectedValues);
  });
});
