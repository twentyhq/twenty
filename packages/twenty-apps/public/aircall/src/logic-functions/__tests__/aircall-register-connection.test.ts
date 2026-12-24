import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { aircallRegisterConnectionHandler } from 'src/logic-functions/aircall-register-connection';
import { fakeAircall } from 'src/logic-functions/services/__tests__/fake-aircall';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AircallApiError } from 'src/logic-functions/types/aircall-api-error';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const CONNECTION_ID = '0b8f0d6e-6a53-4f7e-9b2b-3c1f5e7d9a10';

const register = () =>
  aircallRegisterConnectionHandler({ connectedAccountId: CONNECTION_ID });

describe('aircallRegisterConnectionHandler', () => {
  beforeEach(() => {
    fakeAircall.reset();
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.accessTokens.set(CONNECTION_ID, 'id:token');
    vi.stubGlobal('fetch', fakeAircall.fetch);
    vi.stubEnv('TWENTY_SERVER_ROUTES_URL', 'https://api.twenty.com/hooks');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('should ask for a retry when Aircall fails', async () => {
    fakeAircall.failWith({ method: 'POST', status: 503 });

    await expect(register()).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
    expect(fakeLogicFunctionSdk.authFailureReports).toEqual([]);
  });

  it('should ask for a new key instead of retrying when Aircall rejects the key', async () => {
    fakeAircall.failWith({ method: 'GET', status: 403 });

    await expect(register()).rejects.toBeInstanceOf(AircallApiError);
    expect(fakeLogicFunctionSdk.authFailureReports).toEqual([
      expect.objectContaining({ connectionId: CONNECTION_ID }),
    ]);
  });
});
