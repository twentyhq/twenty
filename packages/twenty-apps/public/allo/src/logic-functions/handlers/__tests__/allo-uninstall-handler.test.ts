import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { alloUninstallHandler } from 'src/logic-functions/handlers/allo-uninstall-handler';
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

const FIRST_CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';
const SECOND_CONNECTION_ID = '9d1c2b3a-4e5f-4a6b-8c7d-0e1f2a3b4c5d';

const allo = { fake: createFakeAllo() };

const buildWebhook = ({
  id,
  connectionId,
}: {
  id: string;
  connectionId: string;
}) => ({
  id,
  url: `https://acme.withtwenty.com/webhook/allo?connectionId=${connectionId}`,
  enabled: true,
  signing_secret: `whsec_${id}`,
});

describe('alloUninstallHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: FIRST_CONNECTION_ID,
      accessToken: 'ak_live_first',
    });
    fakeLogicFunctionSdk.setConnection({
      id: SECOND_CONNECTION_ID,
      accessToken: 'ak_live_second',
    });
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: 'ak_live_first', scopes: [], team: null });
    allo.fake.addApiKey({ apiKey: 'ak_live_second', scopes: [], team: null });
    allo.fake.addWebhooks([
      buildWebhook({ id: 'ep_first', connectionId: FIRST_CONNECTION_ID }),
      buildWebhook({ id: 'ep_second', connectionId: SECOND_CONNECTION_ID }),
      {
        id: 'ep_manual',
        url: 'https://hooks.example.com/allo',
        signing_secret: 'whsec_manual',
      },
    ]);
    vi.stubGlobal('fetch', vi.fn(allo.fake.fetch));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should delete the webhook of every remaining connection and forget it', async () => {
    fakeLogicFunctionSdk.values.set(`allo-webhook:${FIRST_CONNECTION_ID}`, {
      webhookId: 'ep_first',
      signingSecret: 'whsec_ep_first',
    });
    fakeLogicFunctionSdk.values.set(
      `allo-webhook-registration-failed:${SECOND_CONNECTION_ID}`,
      true,
    );

    await expect(alloUninstallHandler()).resolves.toEqual({
      deletedWebhookCount: 2,
      failedConnectionCount: 0,
    });
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual(['ep_manual']);
    expect(fakeLogicFunctionSdk.values.size).toBe(0);
  });

  it('should go on with the other connections when one fails, without logging its key', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    fakeLogicFunctionSdk.setConnection({
      id: FIRST_CONNECTION_ID,
      accessToken: 'ak_live_revoked',
    });

    await expect(alloUninstallHandler()).resolves.toEqual({
      deletedWebhookCount: 1,
      failedConnectionCount: 1,
    });
    expect(allo.fake.listWebhooks().map(({ id }) => id)).toEqual([
      'ep_first',
      'ep_manual',
    ]);
    expect(error).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(FIRST_CONNECTION_ID),
    );
    expect(JSON.stringify(error.mock.calls)).not.toContain('ak_live');
  });

  it('should only forget a connection without a key', async () => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: FIRST_CONNECTION_ID,
      accessToken: null,
    });
    fakeLogicFunctionSdk.values.set(
      `allo-webhook-registration-failed:${FIRST_CONNECTION_ID}`,
      true,
    );

    await expect(alloUninstallHandler()).resolves.toEqual({
      deletedWebhookCount: 0,
      failedConnectionCount: 0,
    });
    expect(fetch).not.toHaveBeenCalled();
    expect(fakeLogicFunctionSdk.values.size).toBe(0);
  });
});
