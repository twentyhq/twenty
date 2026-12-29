import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const { alloPushCompaniesHandler } =
  await import('src/logic-functions/handlers/allo-push-companies-handler');

const API_KEY = 'ak_live_test_key';

const enqueuedPayloads = () =>
  fakeLogicFunctionSdk.enqueuedJobs.flatMap(({ jobs }) =>
    (jobs ?? []).map(({ payload }) => payload),
  );

describe('alloPushCompaniesHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('should queue the edited companies once for each Allo team', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-1',
      accessToken: API_KEY,
      externalAccountId: 'team-1',
    });
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-2',
      accessToken: API_KEY,
      externalAccountId: 'team-2',
    });
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-3',
      accessToken: API_KEY,
      externalAccountId: 'team-2',
    });

    await expect(
      alloPushCompaniesHandler({
        events: [
          { properties: { after: { id: 'company-1', name: 'Acme' } } },
          { properties: { after: { id: 'company-1', name: 'Acme Inc' } } },
          { properties: { after: { id: 'company-2', name: ' ' } } },
        ],
      }),
    ).resolves.toEqual({ scheduledCompanyCount: 1 });

    expect(enqueuedPayloads()).toEqual([
      {
        chainId: expect.any(String),
        connectedAccountId: 'connection-1',
        companyIds: ['company-1'],
        attempt: 1,
      },
      {
        chainId: expect.any(String),
        connectedAccountId: 'connection-2',
        companyIds: ['company-1'],
        attempt: 1,
      },
    ]);
  });

  it('should pace a bulk edit like the first sync', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-1',
      accessToken: API_KEY,
    });

    await alloPushCompaniesHandler({
      events: Array.from({ length: 51 }, (_, index) => ({
        properties: { after: { id: `company-${index}`, name: 'Acme' } },
      })),
    });

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({
        limiter: { max: 1, durationMs: 90_000 },
        jobs: [expect.anything(), expect.anything()],
      }),
    ]);
  });

  it('should queue nothing without an Allo connection', async () => {
    await alloPushCompaniesHandler({
      events: [{ properties: { after: { id: 'company-1', name: 'Acme' } } }],
    });

    expect(enqueuedPayloads()).toEqual([]);
  });

  it('should queue nothing while the contact sync is off', async () => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'false');
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-1',
      accessToken: API_KEY,
    });

    await expect(
      alloPushCompaniesHandler({
        events: [{ properties: { after: { id: 'company-1', name: 'Acme' } } }],
      }),
    ).resolves.toEqual({ scheduledCompanyCount: 0 });
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });
});
