import { beforeEach, describe, expect, it, vi } from 'vitest';

import alloPushCompaniesOnCompanyUpdated from 'src/logic-functions/allo-push-companies-on-company-updated';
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

describe('allo-push-companies-on-company-updated', () => {
  it('should run only when a field Allo shows changes', () => {
    expect(
      alloPushCompaniesOnCompanyUpdated.config.databaseEventTriggerSettings,
    ).toEqual({
      eventName: 'company.updated',
      updatedFields: ['name', 'domainName'],
      batchMode: true,
    });
  });
});

describe('alloPushCompaniesHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
  });

  it('should queue the edited companies once for each Allo connection', async () => {
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-1',
      accessToken: API_KEY,
    });
    fakeLogicFunctionSdk.setConnection({
      id: 'connection-2',
      accessToken: API_KEY,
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

  it('should queue nothing without an Allo connection', async () => {
    await alloPushCompaniesHandler({
      events: [{ properties: { after: { id: 'company-1', name: 'Acme' } } }],
    });

    expect(enqueuedPayloads()).toEqual([]);
  });
});
