import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { getAlloCompanyIdKey } from 'src/logic-functions/utils/get-allo-company-id-key.util';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class CoreApiClient {
    query = mocks.query;
  },
}));

const { alloPushCompaniesJobHandler } =
  await import('src/logic-functions/handlers/allo-push-companies-job-handler');

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = 'connection-1';

const getCompanyKey = (companyId: string) =>
  getAlloCompanyIdKey({ connectedAccountId: CONNECTION_ID, companyId });

const allo = { fake: createFakeAllo() };
const twenty = { fake: createFakeTwenty() };

const runJob = ({
  companyIds = ['company-1', 'company-2'],
  attempt = 1,
}: { companyIds?: string[]; attempt?: number } = {}) =>
  alloPushCompaniesJobHandler({
    chainId: 'chain-1',
    connectedAccountId: CONNECTION_ID,
    companyIds,
    attempt,
  });

const failCompanyUpdates = ({
  alloCompanyId,
  status,
}: {
  alloCompanyId: string;
  status: number;
}) =>
  allo.fake.answer({
    method: 'PUT',
    path: `/v2/api/crm/companies/${alloCompanyId}`,
    respond: () => Response.json({ error: { code: 'X' } }, { status }),
  });

const enqueuedPayloads = () =>
  fakeLogicFunctionSdk.enqueuedJobs.flatMap(({ jobs }) =>
    (jobs ?? []).map(({ payload }) => payload),
  );

describe('alloPushCompaniesJobHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    fakeLogicFunctionSdk.values.set(getCompanyKey('company-1'), 'com-1');
    fakeLogicFunctionSdk.values.set(getCompanyKey('company-2'), 'com-2');
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    allo.fake.addCompanies([
      { id: 'com-1', name: 'Acme' },
      { id: 'com-2', name: 'Globex', website: 'globex.com' },
    ]);
    vi.stubGlobal('fetch', allo.fake.fetch);
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({
      collection: 'companies',
      records: [
        {
          id: 'company-1',
          name: ' Acme Inc ',
          domainName: { primaryLinkUrl: 'acme.com' },
        },
        { id: 'company-2', name: 'Globex Corp', domainName: null },
      ],
    });
    mocks.query.mockReset();
    mocks.query.mockImplementation(twenty.fake.query);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should send the new name and website of each company Allo has, keeping a website only Allo knows', async () => {
    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 2,
    });
    expect(allo.fake.listCompanies()).toEqual([
      { id: 'com-1', name: 'Acme Inc', website: 'acme.com' },
      { id: 'com-2', name: 'Globex Corp', website: 'globex.com' },
    ]);
  });

  it('should leave companies not in Allo yet to their first person, without reading them', async () => {
    fakeLogicFunctionSdk.values.clear();

    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 0,
    });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it('should forget an Allo company that was deleted in Allo', async () => {
    failCompanyUpdates({ alloCompanyId: 'com-1', status: 404 });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 1,
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('company-1: deleted in Allo'),
    );
    expect(fakeLogicFunctionSdk.values.has(getCompanyKey('company-1'))).toBe(
      false,
    );
  });

  it('should skip companies deleted in Twenty or left without a name', async () => {
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({
      collection: 'companies',
      records: [{ id: 'company-2', name: ' ' }],
    });
    mocks.query.mockImplementation(twenty.fake.query);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 0,
    });
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('company-1: deleted in Twenty'),
    );
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('company-2: it has no name'),
    );
    expect(allo.fake.listCompanies()).toEqual([
      { id: 'com-1', name: 'Acme' },
      { id: 'com-2', name: 'Globex', website: 'globex.com' },
    ]);
  });

  it('should skip a company Allo refuses and update the others', async () => {
    failCompanyUpdates({ alloCompanyId: 'com-1', status: 400 });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 1,
    });
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });

  it('should retry later only the companies not updated yet when Allo is busy', async () => {
    failCompanyUpdates({ alloCompanyId: 'com-2', status: 429 });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    await expect(runJob({ attempt: 2 })).resolves.toEqual(
      expect.objectContaining({ success: false, nextAttempt: 3 }),
    );
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({ delayMs: 30_000 }),
    ]);
    expect(enqueuedPayloads()).toEqual([
      {
        chainId: 'chain-1',
        connectedAccountId: CONNECTION_ID,
        companyIds: ['company-2'],
        attempt: 3,
      },
    ]);
  });

  it('should let Twenty retry once the attempts are used up', async () => {
    failCompanyUpdates({ alloCompanyId: 'com-1', status: 503 });

    await expect(runJob({ attempt: 10 })).rejects.toBeInstanceOf(
      RetryableLogicFunctionError,
    );
  });

  it('should stop without retrying when the key may not save companies', async () => {
    failCompanyUpdates({ alloCompanyId: 'com-1', status: 403 });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false }),
    );
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });

  it('should refuse an invalid job', async () => {
    await expect(runJob({ companyIds: [] })).resolves.toEqual({
      success: false,
      error: 'Invalid Allo company push job',
    });
  });
});
