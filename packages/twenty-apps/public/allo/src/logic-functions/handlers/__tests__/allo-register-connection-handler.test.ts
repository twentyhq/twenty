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
import { AlloApiError } from 'src/logic-functions/types/allo-api-error';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';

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
const FUNCTIONS_URL_VARIABLE = 'TWENTY_FUNCTIONS_URL';
const API_URL_VARIABLE = 'TWENTY_API_URL';
const FUNCTIONS_URL = 'https://acme.withtwenty.com';
const WEBHOOK_URL = `${FUNCTIONS_URL}/webhook/allo?connectionId=${CONNECTION_ID}`;
const WEBHOOKS_PATH = '/v2/api/webhooks';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;
const CREATED_REGISTRATION = {
  webhookId: 'ep_created_1',
  signingSecret: 'whsec_created_1',
};
const STORED_WEBHOOK_ID = 'ep_stored';
const LISTED_WEBHOOK_ID = 'ep_listed';
const DISABLED_WEBHOOK = {
  id: 'ep_disabled',
  url: WEBHOOK_URL,
  enabled: false,
  signing_secret: 'whsec_disabled',
};
const KV_ERROR_MESSAGE = 'key-value store unavailable';
const CONNECTION_READ_ERROR_MESSAGE = 'connection service unavailable';
const HOOK_PAYLOAD = {
  connectionProviderId: 'provider-1',
  connectionProviderName: 'allo',
};
const FORBIDDEN_STATUS = 403;
const UNAVAILABLE_STATUS = 503;

const allo = { fake: createFakeAllo() };

const runRegisterHandlerOrThrow = () =>
  alloRegisterConnectionHandler({
    ...HOOK_PAYLOAD,
    connectedAccountId: CONNECTION_ID,
  });

const runRegisterHandlerError = () =>
  runRegisterHandlerOrThrow().catch((error: unknown) => error);

const listWebhookIds = () =>
  allo.fake
    .listWebhooks()
    .map(({ id }) => id)
    .sort();

const connect = () =>
  fakeLogicFunctionSdk.setConnection({
    id: CONNECTION_ID,
    accessToken: API_KEY,
  });

const silenceWarnings = () =>
  vi.spyOn(console, 'warn').mockImplementation(() => {});

const onCreatingWebhook = (sideEffect: () => void) =>
  allo.fake.answer({
    method: 'POST',
    path: WEBHOOKS_PATH,
    respond: () => {
      sideEffect();

      return undefined;
    },
  });

const failCreatingWebhooks = (status: number) =>
  allo.fake.answer({
    method: 'POST',
    path: WEBHOOKS_PATH,
    respond: () => Response.json({ error: { code: 'X' } }, { status }),
  });

describe('alloRegisterConnectionHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    connect();
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);
    vi.stubEnv(FUNCTIONS_URL_VARIABLE, FUNCTIONS_URL);
    vi.stubEnv(API_URL_VARIABLE, 'https://api.twenty.com');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should create a call.completed webhook that names the connection and store its secret', async () => {
    await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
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

    await runRegisterHandlerOrThrow();

    expect(fakeLogicFunctionSdk.values.has(FAILURE_KEY)).toBe(false);
  });

  it('should serve the webhook under /s on the API url when Twenty gives no functions url', async () => {
    vi.stubEnv(FUNCTIONS_URL_VARIABLE, '');
    vi.stubEnv(API_URL_VARIABLE, 'https://twenty.acme.com/');

    await runRegisterHandlerOrThrow();

    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({
        url: `https://twenty.acme.com/s/webhook/allo?connectionId=${CONNECTION_ID}`,
      }),
    ]);
  });

  it('should fail before calling Allo when no Twenty url is known', async () => {
    vi.stubEnv(FUNCTIONS_URL_VARIABLE, '');
    vi.stubEnv(API_URL_VARIABLE, '');

    await expect(runRegisterHandlerOrThrow()).rejects.toThrow(
      `${FUNCTIONS_URL_VARIABLE} or ${API_URL_VARIABLE}`,
    );
    expect(allo.fake.listWebhooks()).toEqual([]);
  });

  it('should adopt the webhook of a run that failed to store it instead of creating a second one', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: REGISTRATION_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runRegisterHandlerOrThrow()).rejects.toThrow(KV_ERROR_MESSAGE);

    fakeLogicFunctionSdk.reset();
    connect();

    await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
    expect(allo.fake.listWebhooks()).toHaveLength(1);
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
  });

  it('should keep the oldest reusable webhook on reconnect and read its secret from Allo again', async () => {
    const rotatedSigningSecret = 'whsec_rotated_in_allo';

    allo.fake.addWebhooks([
      {
        id: STORED_WEBHOOK_ID,
        url: WEBHOOK_URL,
        enabled: true,
        signing_secret: rotatedSigningSecret,
      },
      {
        id: 'ep_newer_reusable',
        url: WEBHOOK_URL,
        enabled: true,
        signing_secret: 'whsec_newer_reusable',
      },
    ]);
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: STORED_WEBHOOK_ID,
      signingSecret: 'whsec_stored',
    });

    await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual({
      webhookId: STORED_WEBHOOK_ID,
      signingSecret: rotatedSigningSecret,
    });
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual([
      STORED_WEBHOOK_ID,
    ]);
  });

  it('should create a new webhook when the listed one is gone by the time its secret is read', async () => {
    allo.fake.addWebhooks([
      {
        id: LISTED_WEBHOOK_ID,
        url: WEBHOOK_URL,
        enabled: true,
        signing_secret: 'whsec_listed',
      },
    ]);
    allo.fake.answer({
      method: 'GET',
      path: `${WEBHOOKS_PATH}/${LISTED_WEBHOOK_ID}`,
      respond: () =>
        Response.json({ error: { code: 'NOT_FOUND' } }, { status: 404 }),
    });

    await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
  });

  it('should fail for good when Allo does not return the secret of the listed webhook', async () => {
    allo.fake.addWebhooks([
      {
        id: LISTED_WEBHOOK_ID,
        url: WEBHOOK_URL,
        enabled: true,
        signing_secret: null,
      },
    ]);

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      AlloInvalidResponseError,
    );
    expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
    expect(allo.fake.listWebhooks()).toHaveLength(1);
  });

  it('should replace a disabled or moved webhook and leave other connections alone', async () => {
    const manualWebhookId = 'ep_manual';
    const otherConnectionWebhookId = 'ep_other_connection';
    const unparsableWebhookId = 'ep_unparsable';

    allo.fake.addWebhooks([
      DISABLED_WEBHOOK,
      {
        id: 'ep_old_domain',
        url: `https://old.example.com/s/webhook/allo?connectionId=${CONNECTION_ID}`,
        enabled: true,
        signing_secret: 'whsec_old_domain',
      },
      {
        id: otherConnectionWebhookId,
        url: `${FUNCTIONS_URL}/webhook/allo?connectionId=${OTHER_CONNECTION_ID}`,
        enabled: true,
        signing_secret: 'whsec_other',
      },
      {
        id: manualWebhookId,
        url: 'https://hooks.example.com/allo',
        enabled: true,
        signing_secret: 'whsec_manual',
      },
      {
        id: unparsableWebhookId,
        url: 'not a url',
        enabled: true,
        signing_secret: 'whsec_unparsable',
      },
    ]);

    await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
    expect(listWebhookIds()).toEqual([
      CREATED_REGISTRATION.webhookId,
      manualWebhookId,
      otherConnectionWebhookId,
      unparsableWebhookId,
    ]);
  });

  it.each([
    { name: 'a rate limit', status: 429 },
    { name: 'an Allo outage', status: UNAVAILABLE_STATUS },
  ])('should ask Twenty to retry after $name', async ({ status }) => {
    failCreatingWebhooks(status);

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should ask Twenty to retry when Allo cannot be reached', async () => {
    allo.fake.answer({
      method: 'GET',
      path: WEBHOOKS_PATH,
      respond: () => Promise.reject(new TypeError('fetch failed')),
    });

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it.each([
    { name: 'a bad request', status: 400 },
    { name: 'a refusal', status: FORBIDDEN_STATUS },
  ])('should not retry $name from Allo', async ({ status }) => {
    failCreatingWebhooks(status);

    const error = await runRegisterHandlerError();

    expect(error).toBeInstanceOf(AlloApiError);
    expect(error).not.toBeInstanceOf(RetryableLogicFunctionError);
  });

  it('should retry a key-value store failure while storing the registration', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: REGISTRATION_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should let Twenty flag a connection that needs a reconnect', async () => {
    const authFailure = new AppConnectionAuthFailedError(CONNECTION_ID);

    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: authFailure,
    });

    await expect(runRegisterHandlerError()).resolves.toBe(authFailure);
  });

  it('should retry when Twenty cannot read the connection', async () => {
    fakeLogicFunctionSdk.breakConnection({
      id: CONNECTION_ID,
      error: new Error(CONNECTION_READ_ERROR_MESSAGE),
    });

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it.each([
    {
      name: 'it is disconnected',
      disconnect: () =>
        fakeLogicFunctionSdk.disconnectConnection(CONNECTION_ID),
    },
    {
      name: 'it is deleted',
      disconnect: () => fakeLogicFunctionSdk.removeConnection(CONNECTION_ID),
    },
  ])(
    'should remove every webhook of the connection and finish when the connection is gone meanwhile because $name',
    async ({ disconnect }) => {
      fakeLogicFunctionSdk.values.set(FAILURE_KEY, true);
      onCreatingWebhook(() => {
        allo.fake.addWebhooks([
          {
            id: 'ep_concurrent',
            url: WEBHOOK_URL,
            enabled: true,
            signing_secret: 'whsec_concurrent',
          },
        ]);
        disconnect();
      });

      await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
      expect(fakeLogicFunctionSdk.values.size).toBe(0);
      expect(allo.fake.listWebhooks()).toEqual([]);
    },
  );

  it.each([
    { name: 'the connection is still listed', breakListing: () => {} },
    {
      name: 'listing connections fails too',
      breakListing: () =>
        fakeLogicFunctionSdk.breakListing(
          new Error(CONNECTION_READ_ERROR_MESSAGE),
        ),
    },
  ])(
    'should keep its registration and retry when reading the connection again fails and $name',
    async ({ breakListing }) => {
      onCreatingWebhook(() => {
        fakeLogicFunctionSdk.breakConnection({
          id: CONNECTION_ID,
          error: new Error(CONNECTION_READ_ERROR_MESSAGE),
        });
        breakListing();
      });

      await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
        RetryableLogicFunctionError,
      );
      expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
        CREATED_REGISTRATION,
      );
      expect(listWebhookIds()).toEqual([CREATED_REGISTRATION.webhookId]);
    },
  );

  it('should delete a newer webhook a concurrent run created for the same connection', async () => {
    onCreatingWebhook(() =>
      allo.fake.addWebhooks([
        {
          id: 'ep_concurrent',
          url: WEBHOOK_URL,
          enabled: true,
          signing_secret: 'whsec_concurrent',
          created_at: '2099-01-01T00:00:00.000Z',
        },
      ]),
    );

    await runRegisterHandlerOrThrow();

    expect(listWebhookIds()).toEqual([CREATED_REGISTRATION.webhookId]);
  });

  it('should leave one webhook when two runs for the same connection overlap', async () => {
    const waitingRuns: (() => void)[] = [];

    allo.fake.answer({
      method: 'POST',
      path: WEBHOOKS_PATH,
      respond: () =>
        new Promise<undefined>((resolve) => {
          waitingRuns.push(() => resolve(undefined));

          if (waitingRuns.length === 2) {
            waitingRuns.forEach((release) => release());
          }
        }),
    });

    await Promise.all([
      runRegisterHandlerOrThrow(),
      runRegisterHandlerOrThrow(),
    ]);

    expect(listWebhookIds()).toEqual([CREATED_REGISTRATION.webhookId]);
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
  });

  it('should not adopt a webhook that no longer sends finished calls', async () => {
    allo.fake.addWebhooks([
      {
        id: 'ep_unsubscribed',
        url: WEBHOOK_URL,
        topics: ['sms.received'],
        enabled: true,
        signing_secret: 'whsec_unsubscribed',
      },
    ]);

    await runRegisterHandlerOrThrow();

    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
    expect(listWebhookIds()).toEqual([CREATED_REGISTRATION.webhookId]);
  });

  it('should keep a working registration when clearing the recorded failure fails', async () => {
    const warn = silenceWarnings();

    fakeLogicFunctionSdk.breakKv({
      operation: 'delete',
      key: FAILURE_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(KV_ERROR_MESSAGE),
    );
  });

  it.each([
    { name: 'refuses', status: FORBIDDEN_STATUS },
    { name: 'is down', status: UNAVAILABLE_STATUS },
  ])(
    'should keep a working registration when Allo $name deleting a stale webhook, naming the webhook but not its secret',
    async ({ status }) => {
      const warn = silenceWarnings();

      allo.fake.addWebhooks([DISABLED_WEBHOOK]);
      allo.fake.answer({
        method: 'DELETE',
        path: `${WEBHOOKS_PATH}/${DISABLED_WEBHOOK.id}`,
        respond: () => new Response(null, { status }),
      });

      await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
      expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
        CREATED_REGISTRATION,
      );
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(DISABLED_WEBHOOK.id),
      );
      expect(JSON.stringify(warn.mock.calls)).not.toContain('whsec_');
    },
  );
});

describe('alloRegisterConnectionFailureHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
  });

  it('should record that Allo could not be set up for the connection', async () => {
    await alloRegisterConnectionFailureHandler({
      payload: { ...HOOK_PAYLOAD, connectedAccountId: CONNECTION_ID },
      error: { type: 'Error', message: 'boom' },
      job: { id: 'job-1', attemptsMade: 3 },
    });

    expect([...fakeLogicFunctionSdk.values]).toEqual([[FAILURE_KEY, true]]);
  });
});
