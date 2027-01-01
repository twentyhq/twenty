import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AppConnectionAuthFailedError,
  RetryableLogicFunctionError,
} from 'twenty-sdk/logic-function';
import { isDefined } from 'twenty-sdk/utils';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import {
  ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
  ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
} from 'src/constants/universal-identifiers';
import { alloRegisterConnectionHandler } from 'src/logic-functions/allo-register-connection';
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
const SERVER_ROUTES_URL_VARIABLE = 'TWENTY_SERVER_ROUTES_URL';
const WEBHOOK_ROUTE_URL = `https://api.twenty.com/webhooks/server/registration-1/${ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}`;
const WEBHOOK_URL = `${WEBHOOK_ROUTE_URL}?connectionId=${CONNECTION_ID}`;
const CLAIM_KEY = `allo-connection:${CONNECTION_ID}`;
const WEBHOOKS_PATH = '/v2/api/webhooks';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const BACKFILL_KEY = `allo-backfill:${CONNECTION_ID}`;
const PEOPLE_SYNC_KEY = `allo-people-sync:${CONNECTION_ID}`;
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
const KEY_REJECTED_REASON =
  'Allo rejected the stored API key. Reconnect Allo with a new key.';
const UNAUTHORIZED_STATUS = 401;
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

const enqueuedJobsOf = (logicFunctionUniversalIdentifier: string) =>
  fakeLogicFunctionSdk.enqueuedJobs.filter(
    (enqueued) =>
      enqueued.logicFunctionUniversalIdentifier ===
      logicFunctionUniversalIdentifier,
  );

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
    vi.stubEnv(
      SERVER_ROUTES_URL_VARIABLE,
      'https://api.twenty.com/webhooks/server/registration-1',
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should create a webhook for calls and answers that names the connection and store its secret', async () => {
    await expect(runRegisterHandlerOrThrow()).resolves.toBeUndefined();
    expect(allo.fake.listWebhooks()).toEqual([
      expect.objectContaining({
        url: WEBHOOK_URL,
        topics: ['call.completed', 'call.answered', 'summary.updated'],
      }),
    ]);
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
  });

  it('should queue the first page of the last 30 days of calls once per connection', async () => {
    vi.useFakeTimers({ now: Date.UTC(2026, 11, 15, 19, 0), toFake: ['Date'] });

    await runRegisterHandlerOrThrow();
    await runRegisterHandlerOrThrow();

    expect(
      enqueuedJobsOf(ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER),
    ).toEqual([
      {
        logicFunctionUniversalIdentifier:
          ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
        retryLimit: 3,
        jobs: [
          {
            payload: {
              connectedAccountId: CONNECTION_ID,
              from: '2026-11-15',
              to: '2026-12-16',
              page: 1,
            },
            jobId: `allo-backfill-${CONNECTION_ID}-1`,
          },
        ],
      },
    ]);
  });

  it('should queue the past calls again on a retry when marking them as started failed', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: BACKFILL_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(fakeLogicFunctionSdk.values.has(BACKFILL_KEY)).toBe(false);
    expect(
      enqueuedJobsOf(ALLO_BACKFILL_CALLS_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER),
    ).toHaveLength(1);
  });

  it('should send nobody to Allo while the contact sync is off', async () => {
    await runRegisterHandlerOrThrow();

    expect(
      enqueuedJobsOf(ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER),
    ).toEqual([]);
  });

  it('should queue the first page of people on each connect while the contact sync is on', async () => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');

    await runRegisterHandlerOrThrow();
    await runRegisterHandlerOrThrow();

    expect(
      enqueuedJobsOf(ALLO_SYNC_PEOPLE_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER).map(
        ({ jobs }) => jobs?.[0].payload,
      ),
    ).toEqual([
      {
        connectedAccountId: CONNECTION_ID,
        runId: expect.any(String),
        page: 1,
      },
      {
        connectedAccountId: CONNECTION_ID,
        runId: fakeLogicFunctionSdk.values.get(PEOPLE_SYNC_KEY),
        page: 1,
      },
    ]);
  });

  it('should ask Twenty to retry when the push of people cannot start', async () => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: PEOPLE_SYNC_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should claim the connection for this workspace once its secret is stored', async () => {
    await runRegisterHandlerOrThrow();

    expect(fakeLogicFunctionSdk.serverClaims.has(CLAIM_KEY)).toBe(true);
  });

  it('should not claim the connection when its secret could not be stored', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: REGISTRATION_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await runRegisterHandlerError();

    expect(fakeLogicFunctionSdk.serverClaims.has(CLAIM_KEY)).toBe(false);
  });

  it('should retry when the connection cannot be claimed', async () => {
    fakeLogicFunctionSdk.breakKv({
      operation: 'set',
      key: CLAIM_KEY,
      error: new Error(KV_ERROR_MESSAGE),
    });

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should remove what it registered when the connection is disconnected during the run', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    onCreatingWebhook(() =>
      fakeLogicFunctionSdk.breakConnection({
        id: CONNECTION_ID,
        error: new Error(CONNECTION_READ_ERROR_MESSAGE),
      }),
    );

    await expect(runRegisterHandlerOrThrow()).rejects.toThrow(
      CONNECTION_READ_ERROR_MESSAGE,
    );

    expect(listWebhookIds()).toEqual([]);
    expect(fakeLogicFunctionSdk.values.has(REGISTRATION_KEY)).toBe(false);
    expect(fakeLogicFunctionSdk.serverClaims.has(CLAIM_KEY)).toBe(false);
  });

  it('should fail before calling Allo when Twenty gives the app no webhook address', async () => {
    vi.stubEnv(SERVER_ROUTES_URL_VARIABLE, '');

    await expect(runRegisterHandlerOrThrow()).rejects.toThrow(
      'getServerRouteUrl',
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
        url: `https://old.example.com/webhooks/server/registration-1/${ALLO_WEBHOOK_RESOLVER_LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}?connectionId=${CONNECTION_ID}`,
        enabled: true,
        signing_secret: 'whsec_old_domain',
      },
      {
        id: otherConnectionWebhookId,
        url: `${WEBHOOK_ROUTE_URL}?connectionId=${OTHER_CONNECTION_ID}`,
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

  it.each([
    { name: 'an unknown key', status: UNAUTHORIZED_STATUS },
    { name: 'a refused key', status: FORBIDDEN_STATUS },
  ])(
    'should ask for a reconnect when Allo answers $name',
    async ({ status }) => {
      failCreatingWebhooks(status);

      await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
        AlloApiError,
      );
      expect(fakeLogicFunctionSdk.authFailureReports).toEqual([
        { connectionId: CONNECTION_ID, reason: KEY_REJECTED_REASON },
      ]);
    },
  );

  it.each([
    { name: 'a bad request', status: 400 },
    { name: 'an outage', status: UNAVAILABLE_STATUS },
  ])(
    'should not ask for a reconnect after $name from Allo',
    async ({ status }) => {
      failCreatingWebhooks(status);

      await runRegisterHandlerError();

      expect(fakeLogicFunctionSdk.authFailureReports).toEqual([]);
    },
  );

  it('should retry when Twenty cannot record that Allo rejected the key', async () => {
    failCreatingWebhooks(UNAUTHORIZED_STATUS);
    fakeLogicFunctionSdk.breakAuthFailureReporting(
      new Error(CONNECTION_READ_ERROR_MESSAGE),
    );

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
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

  it.each([
    { name: 'no creation time', createdAt: null },
    { name: 'the same creation time', createdAt: '2026-01-01T00:00:00.000Z' },
  ])(
    'should leave the webhook of the later run when two staggered runs create webhooks with $name',
    async ({ createdAt }) => {
      const laterWebhookId = 'ep_a_later_run';
      const laterRun: {
        reachCreation: () => void;
        release: () => void;
        done?: Promise<void>;
      } = { reachCreation: () => {}, release: () => {} };
      const storeKeyValue = fakeLogicFunctionSdk.module.kv.set;

      allo.fake.createNextWebhooksAs([
        { id: 'ep_z_earlier_run', created_at: createdAt },
        { id: laterWebhookId, created_at: createdAt },
      ]);
      allo.fake.answer({
        method: 'POST',
        path: WEBHOOKS_PATH,
        respond: () => {
          if (!isDefined(laterRun.done)) {
            laterRun.done = runRegisterHandlerOrThrow();

            return new Promise<undefined>((resolve) => {
              laterRun.reachCreation = () => resolve(undefined);
            });
          }

          laterRun.reachCreation();

          return new Promise<undefined>((resolve) => {
            laterRun.release = () => resolve(undefined);
          });
        },
      });
      vi.spyOn(fakeLogicFunctionSdk.module.kv, 'set')
        .mockImplementationOnce(storeKeyValue)
        .mockImplementationOnce(async (...setArguments) => {
          await storeKeyValue(...setArguments);
          laterRun.release();
          await laterRun.done;
        });

      await runRegisterHandlerOrThrow();

      expect(listWebhookIds()).toEqual([laterWebhookId]);
      expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
        expect.objectContaining({ webhookId: laterWebhookId }),
      );
    },
  );

  it('should move to an older webhook that shows up without a creation time, and delete its own', async () => {
    const concurrentRegistration = {
      webhookId: 'ep_a_concurrent',
      signingSecret: 'whsec_concurrent',
    };

    allo.fake.createNextWebhooksAs([{ id: 'ep_z_own', created_at: null }]);
    onCreatingWebhook(() =>
      allo.fake.addWebhooks([
        {
          id: concurrentRegistration.webhookId,
          url: WEBHOOK_URL,
          enabled: true,
          signing_secret: concurrentRegistration.signingSecret,
          created_at: null,
        },
      ]),
    );

    await runRegisterHandlerOrThrow();

    expect(listWebhookIds()).toEqual([concurrentRegistration.webhookId]);
    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      concurrentRegistration,
    );
  });

  it('should retry, deleting nothing, when an older webhook keeps showing up', async () => {
    const listings = { count: 0 };

    allo.fake.answer({
      method: 'GET',
      path: WEBHOOKS_PATH,
      respond: () => {
        listings.count += 1;
        allo.fake.addWebhooks([
          {
            id: `ep_a_concurrent_${9 - listings.count}`,
            url: WEBHOOK_URL,
            enabled: true,
            signing_secret: 'whsec_concurrent',
            created_at: '2020-01-01T00:00:00.000Z',
          },
        ]);

        return undefined;
      },
    });

    await expect(runRegisterHandlerError()).resolves.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(listWebhookIds()).toHaveLength(listings.count);
    expect(fakeLogicFunctionSdk.serverClaims.has(CLAIM_KEY)).toBe(false);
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

  it('should replace a webhook made before answers were sent', async () => {
    allo.fake.addWebhooks([
      {
        id: 'ep_calls_only',
        url: WEBHOOK_URL,
        topics: ['call.completed'],
        enabled: true,
        signing_secret: 'whsec_calls_only',
      },
    ]);

    await runRegisterHandlerOrThrow();

    expect(fakeLogicFunctionSdk.values.get(REGISTRATION_KEY)).toEqual(
      CREATED_REGISTRATION,
    );
    expect(listWebhookIds()).toEqual([CREATED_REGISTRATION.webhookId]);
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
