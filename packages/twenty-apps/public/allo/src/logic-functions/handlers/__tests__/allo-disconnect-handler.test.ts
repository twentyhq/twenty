import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppConnectionAuthFailedError } from 'twenty-sdk/logic-function';

import { alloDisconnectHandler } from 'src/logic-functions/handlers/allo-disconnect-handler';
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
const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const OTHER_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const REGISTRATION_KEY = `allo-webhook:${CONNECTION_ID}`;
const FAILURE_KEY = `allo-webhook-registration-failed:${CONNECTION_ID}`;
const STORED_WEBHOOK_ID = 'ep_stored';
const STORED_SIGNING_SECRET = 'whsec_stored';
const OTHER_CONNECTION_WEBHOOK_ID = 'ep_other_connection';

const buildWebhookUrl = (connectionId: string) =>
  `https://acme.withtwenty.com/webhook/allo?connectionId=${connectionId}`;

const allo = { fake: createFakeAllo() };

const runDisconnectHandlerOrThrow = () =>
  alloDisconnectHandler({ connectedAccountId: CONNECTION_ID });

const silenceWarnings = () =>
  vi.spyOn(console, 'warn').mockImplementation(() => {});

const runDisconnectHandlerError = () =>
  runDisconnectHandlerOrThrow().then(
    () => new Error('expected the disconnect to fail'),
    (error: Error) => error,
  );

describe('alloDisconnectHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    fakeLogicFunctionSdk.values.set(REGISTRATION_KEY, {
      webhookId: STORED_WEBHOOK_ID,
      signingSecret: STORED_SIGNING_SECRET,
    });
    fakeLogicFunctionSdk.values.set(FAILURE_KEY, true);
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    allo.fake.addWebhooks([
      {
        id: STORED_WEBHOOK_ID,
        url: buildWebhookUrl(CONNECTION_ID),
        enabled: true,
        signing_secret: STORED_SIGNING_SECRET,
      },
      {
        id: OTHER_CONNECTION_WEBHOOK_ID,
        url: buildWebhookUrl(OTHER_CONNECTION_ID),
        enabled: true,
        signing_secret: 'whsec_other',
      },
    ]);
    vi.stubGlobal('fetch', allo.fake.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should delete the connection webhook in Allo and forget its secret, reading the connection once', async () => {
    await expect(runDisconnectHandlerOrThrow()).resolves.toBeUndefined();
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual([
      OTHER_CONNECTION_WEBHOOK_ID,
    ]);
    expect(fakeLogicFunctionSdk.values.size).toBe(0);
    expect(fakeLogicFunctionSdk.connectionReads).toEqual([CONNECTION_ID]);
  });

  it('should delete a webhook a failed registration left without a stored secret', async () => {
    fakeLogicFunctionSdk.values.delete(REGISTRATION_KEY);

    await expect(runDisconnectHandlerOrThrow()).resolves.toBeUndefined();
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual([
      OTHER_CONNECTION_WEBHOOK_ID,
    ]);
  });

  it('should end quietly on the keyless run Twenty makes on delete', async () => {
    const warn = silenceWarnings();

    await runDisconnectHandlerOrThrow();
    fakeLogicFunctionSdk.disconnectConnection(CONNECTION_ID);

    await expect(runDisconnectHandlerOrThrow()).resolves.toBeUndefined();
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual([
      OTHER_CONNECTION_WEBHOOK_ID,
    ]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('should forget the secret and name the webhook left behind when Allo cannot be reached', async () => {
    allo.fake.answer({
      method: 'DELETE',
      path: `/v2/api/webhooks/${STORED_WEBHOOK_ID}`,
      respond: () => new Response(null, { status: 503 }),
    });

    const error = await runDisconnectHandlerError();

    expect(error.message).toContain(STORED_WEBHOOK_ID);
    expect(error.message).not.toContain(STORED_SIGNING_SECRET);
    expect(error.message).not.toContain(API_KEY);
    expect(fakeLogicFunctionSdk.values.size).toBe(0);
  });

  it.each([
    {
      name: 'while a webhook is registered',
      forgetRegistration: () => {},
      expectedMessage: STORED_WEBHOOK_ID,
    },
    {
      name: 'while nothing is stored',
      forgetRegistration: () =>
        fakeLogicFunctionSdk.values.delete(REGISTRATION_KEY),
      expectedMessage: 'not stored',
    },
  ])(
    'should report a connection it cannot read $name',
    async ({ forgetRegistration, expectedMessage }) => {
      forgetRegistration();
      fakeLogicFunctionSdk.breakConnection({
        id: CONNECTION_ID,
        error: new Error('metadata API timed out'),
      });

      await expect(runDisconnectHandlerOrThrow()).rejects.toThrow(
        expectedMessage,
      );
      expect(fakeLogicFunctionSdk.values.size).toBe(0);
    },
  );

  it.each([
    {
      name: 'the connection is flagged as needing a reconnect',
      breakAccess: () =>
        fakeLogicFunctionSdk.breakConnection({
          id: CONNECTION_ID,
          error: new AppConnectionAuthFailedError(CONNECTION_ID),
        }),
    },
    {
      name: 'the connection was disconnected',
      breakAccess: () =>
        fakeLogicFunctionSdk.disconnectConnection(CONNECTION_ID),
    },
    {
      name: 'the connection was deleted',
      breakAccess: () => fakeLogicFunctionSdk.removeConnection(CONNECTION_ID),
    },
    {
      name: 'Allo no longer accepts the key',
      breakAccess: () =>
        fakeLogicFunctionSdk.setConnection({
          id: CONNECTION_ID,
          accessToken: `${API_KEY_PREFIX}_revoked_key`,
        }),
    },
  ])(
    'should forget the secret and warn about the webhook left behind when $name',
    async ({ breakAccess }) => {
      const warn = silenceWarnings();

      breakAccess();

      await expect(runDisconnectHandlerOrThrow()).resolves.toBeUndefined();
      expect(fakeLogicFunctionSdk.values.size).toBe(0);
      expect(allo.fake.listWebhooks()).toHaveLength(2);
      expect(warn).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining(`(${STORED_WEBHOOK_ID}) may be left in Allo`),
      );
      expect(JSON.stringify(warn.mock.calls)).not.toContain('whsec_');
      expect(JSON.stringify(warn.mock.calls)).not.toContain(API_KEY_PREFIX);
    },
  );
});
