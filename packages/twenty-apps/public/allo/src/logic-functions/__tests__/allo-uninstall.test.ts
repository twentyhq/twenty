import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alloUninstallHandler } from 'src/logic-functions/allo-uninstall';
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
const FIRST_CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const SECOND_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
const UNREGISTERED_CONNECTION_ID = '5e6f7a8b-1c2d-4e3f-9a0b-1c2d3e4f5a6b';
const WEBHOOK_ROUTE_URL =
  'https://api.twenty.com/webhooks/server/registration-1/allo';
const FOREIGN_WEBHOOK_ID = 'ep_foreign';
const UNAVAILABLE_STATUS = 503;

const allo = { fake: createFakeAllo() };

const getWebhookId = (connectionId: string) => `ep_${connectionId}`;
const getRegistrationKey = (connectionId: string) =>
  `allo-webhook:${connectionId}`;
const getClaimKey = (connectionId: string) => `allo-connection:${connectionId}`;

const buildWebhook = (connectionId: string): FakeAlloWebhook => ({
  id: getWebhookId(connectionId),
  url: `${WEBHOOK_ROUTE_URL}?connectionId=${connectionId}`,
  enabled: true,
  signing_secret: `whsec_${connectionId}`,
});

const registerConnection = (connectionId: string) => {
  fakeLogicFunctionSdk.setConnection({
    id: connectionId,
    accessToken: API_KEY,
  });
  fakeLogicFunctionSdk.values.set(getRegistrationKey(connectionId), {
    webhookId: getWebhookId(connectionId),
    signingSecret: `whsec_${connectionId}`,
  });
  fakeLogicFunctionSdk.serverClaims.add(getClaimKey(connectionId));
  allo.fake.addWebhooks([buildWebhook(connectionId)]);
};

const listWebhookIds = () => allo.fake.listWebhooks().map(({ id }) => id);

describe('alloUninstallHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    allo.fake.addWebhooks([
      {
        id: FOREIGN_WEBHOOK_ID,
        url: 'https://example.com/hooks/allo',
        enabled: true,
        signing_secret: 'whsec_foreign',
      },
    ]);
    registerConnection(FIRST_CONNECTION_ID);
    registerConnection(SECOND_CONNECTION_ID);
    vi.stubGlobal('fetch', allo.fake.fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should delete the webhook of every Allo connection and leave the ones it did not create', async () => {
    await expect(alloUninstallHandler()).resolves.toBeUndefined();

    expect(listWebhookIds()).toEqual([FOREIGN_WEBHOOK_ID]);
  });

  it('should forget the signing secret and the claim of every Allo connection', async () => {
    await alloUninstallHandler();

    expect([...fakeLogicFunctionSdk.values.keys()]).toEqual([]);
    expect([...fakeLogicFunctionSdk.serverClaims]).toEqual([]);
  });

  it('should drop the claim of a connection that has no webhook stored', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: UNREGISTERED_CONNECTION_ID,
      accessToken: API_KEY,
    });
    fakeLogicFunctionSdk.serverClaims.add(
      getClaimKey(UNREGISTERED_CONNECTION_ID),
    );

    await alloUninstallHandler();

    expect([...fakeLogicFunctionSdk.serverClaims]).toEqual([]);
  });

  it('should keep cleaning up the other connections when Allo fails for one', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    allo.fake.answer({
      method: 'DELETE',
      path: `/v2/api/webhooks/${getWebhookId(FIRST_CONNECTION_ID)}`,
      respond: () =>
        Response.json(
          { error: { code: 'UNAVAILABLE' } },
          { status: UNAVAILABLE_STATUS },
        ),
    });

    await expect(alloUninstallHandler()).resolves.toBeUndefined();

    expect(listWebhookIds()).toEqual([
      FOREIGN_WEBHOOK_ID,
      getWebhookId(FIRST_CONNECTION_ID),
    ]);
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining(FIRST_CONNECTION_ID),
    );
    expect(errorSpy).not.toHaveBeenCalledWith(expect.stringContaining(API_KEY));
  });

  it('should not call Allo when the workspace has no Allo connection', async () => {
    const fetchSpy = vi.fn(allo.fake.fetch);

    fakeLogicFunctionSdk.reset();
    vi.stubGlobal('fetch', fetchSpy);

    await expect(alloUninstallHandler()).resolves.toBeUndefined();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
