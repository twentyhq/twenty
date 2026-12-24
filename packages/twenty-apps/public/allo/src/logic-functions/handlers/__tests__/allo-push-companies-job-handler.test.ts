import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { RetryableLogicFunctionError } from 'twenty-sdk/logic-function';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

const mocks = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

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
    mutation = mocks.mutation;
  },
}));

const { alloPushCompaniesJobHandler } =
  await import('src/logic-functions/handlers/allo-push-companies-job-handler');

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = 'connection-1';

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
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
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
          alloCompanyId: 'com-1',
          name: ' Acme Inc ',
          domainName: { primaryLinkUrl: 'acme.com' },
        },
        {
          id: 'company-2',
          alloCompanyId: 'com-2',
          name: 'Globex Corp',
          domainName: null,
        },
      ],
    });
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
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

  it('should leave companies not in Allo yet to their first person', async () => {
    twenty.fake.seed({
      collection: 'companies',
      records: [
        { id: 'company-1', name: 'Acme Inc' },
        { id: 'company-2', name: 'Globex Corp', alloCompanyId: null },
      ],
    });

    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 0,
    });
    expect(allo.fake.listCompanies()).toEqual([
      { id: 'com-1', name: 'Acme' },
      { id: 'com-2', name: 'Globex', website: 'globex.com' },
    ]);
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
    expect(twenty.fake.list('companies')).toContainEqual(
      expect.objectContaining({ id: 'company-1', alloCompanyId: null }),
    );
  });

  it('should keep an Allo company saved meanwhile when the old one was deleted in Allo', async () => {
    failCompanyUpdates({ alloCompanyId: 'com-1', status: 404 });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    twenty.fake.runBeforeNextMutation({
      mutationName: 'updateCompanies',
      run: () =>
        twenty.fake.seed({
          collection: 'companies',
          records: [
            { id: 'company-1', alloCompanyId: 'com-new', name: 'Acme Inc' },
          ],
        }),
    });

    await runJob({ companyIds: ['company-1'] });

    expect(twenty.fake.list('companies')).toContainEqual(
      expect.objectContaining({ id: 'company-1', alloCompanyId: 'com-new' }),
    );
  });

  it('should skip companies deleted in Twenty or left without a name', async () => {
    twenty.fake.seed({
      collection: 'companies',
      records: [
        {
          id: 'company-1',
          alloCompanyId: 'com-1',
          name: 'Acme Inc',
          deletedAt: '2026-12-21T10:00:00.000Z',
        },
        { id: 'company-2', alloCompanyId: 'com-2', name: ' ' },
      ],
    });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 0,
    });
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
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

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
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining(
        'attempt 3 of 10 is scheduled for the remaining 1',
      ),
    );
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

  it('should send no company queued before the contact sync was turned off', async () => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'false');

    await expect(runJob()).resolves.toEqual({
      success: true,
      updatedCompanyCount: 0,
    });
    expect(allo.fake.listCompanies()).toEqual([
      expect.objectContaining({ name: 'Acme' }),
      expect.objectContaining({ name: 'Globex' }),
    ]);
  });
});
