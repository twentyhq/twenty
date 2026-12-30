import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallUninstallHandler } from 'src/logic-functions/aircall-uninstall';
import { fakeAircall } from 'src/logic-functions/services/__tests__/fake-aircall';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AircallWebhookRegistrationService } from 'src/logic-functions/services/aircall-webhook-registration.service';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

describe('aircallUninstallHandler', () => {
  beforeEach(() => {
    fakeAircall.reset();
    fakeLogicFunctionSdk.reset();
    vi.stubGlobal('fetch', fakeAircall.fetch);
    vi.stubEnv('TWENTY_SERVER_ROUTES_URL', 'https://api.twenty.com/hooks');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should clean up the other connections when one has no usable key', async () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    for (const connectionId of ['broken', 'working']) {
      fakeLogicFunctionSdk.accessTokens.set(connectionId, 'id:token');
      await new AircallWebhookRegistrationService(
        connectionId,
      ).registerOrThrow();
    }

    fakeLogicFunctionSdk.accessTokens.set('broken', '');

    await aircallUninstallHandler();

    expect(fakeAircall.webhooks.map(({ url }) => url)).toEqual([
      expect.stringContaining('connectionId=broken'),
    ]);
    expect(fakeLogicFunctionSdk.claims.size).toBe(0);
    expect(consoleError).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('broken'),
    );
  });
});
