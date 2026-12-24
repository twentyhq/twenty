import { isString } from '@sniptt/guards';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloCompanyPushService } from 'src/logic-functions/services/allo-company-push.service';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';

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

const API_KEY = 'ak_live_test_key';
const COMPANY_ID = 'company-1';
const COMPANY = { name: 'Acme', website: 'https://acme.com' };

const allo = { fake: createFakeAllo() };
const twenty = { fake: createFakeTwenty() };

const savedAlloCompanyId = (): string | null => {
  const alloCompanyId = twenty.fake
    .list('companies')
    .find(({ id }) => id === COMPANY_ID)?.alloCompanyId;

  return isString(alloCompanyId) ? alloCompanyId : null;
};

const createCompanyPushService = () =>
  new AlloCompanyPushService(new AlloApiService(API_KEY));

const findOrCreateAlloCompanyId = () =>
  createCompanyPushService().findOrCreateAlloCompanyIdOrThrow({
    companyId: COMPANY_ID,
    alloCompanyId: savedAlloCompanyId(),
    company: COMPANY,
  });

describe('AlloCompanyPushService', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({
      collection: 'companies',
      records: [{ id: COMPANY_ID }, { id: 'company-2' }],
    });
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create the Allo company once and remember it', async () => {
    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-1');
    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-1');

    expect(allo.fake.listCompanies()).toEqual([
      { id: 'com-created-1', ...COMPANY },
    ]);
    expect(savedAlloCompanyId()).toBe('com-created-1');
  });

  it('should send the current name and website of the remembered company', async () => {
    allo.fake.addCompanies([{ id: 'com-1', name: 'Old name' }]);
    twenty.fake.seed({
      collection: 'companies',
      records: [{ id: COMPANY_ID, alloCompanyId: 'com-1' }],
    });

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-1');
    expect(allo.fake.listCompanies()).toEqual([{ id: 'com-1', ...COMPANY }]);
  });

  it('should find or create the company again when Allo no longer has the remembered one', async () => {
    twenty.fake.seed({
      collection: 'companies',
      records: [{ id: COMPANY_ID, alloCompanyId: 'com-deleted' }],
    });

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-1');
    expect(savedAlloCompanyId()).toBe('com-created-1');
  });

  it('should reuse the company saved by hand in Allo with the same name', async () => {
    allo.fake.addCompanies([
      { id: 'com-acme-labs', name: 'Acme Labs' },
      { id: 'com-by-hand', name: ' acme ' },
    ]);

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-by-hand');
    expect(allo.fake.listCompanies()).toHaveLength(2);
  });

  it('should not reuse a company another Twenty company was sent to', async () => {
    allo.fake.addCompanies([{ id: 'com-taken', name: 'Acme' }]);
    twenty.fake.seed({
      collection: 'companies',
      records: [{ id: 'company-2', alloCompanyId: 'com-taken' }],
    });

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-2');
  });

  it('should not reuse the company of a company in the trash', async () => {
    allo.fake.addCompanies([{ id: 'com-taken', name: 'Acme' }]);
    twenty.fake.seed({
      collection: 'companies',
      records: [
        {
          id: 'company-2',
          alloCompanyId: 'com-taken',
          deletedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    });

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-2');
  });

  it('should reuse the company it created when saving its id failed', async () => {
    twenty.fake.runBeforeNextMutation({
      mutationName: 'updateCompanies',
      run: () => {
        throw new Error('Twenty is unavailable');
      },
    });

    await expect(findOrCreateAlloCompanyId()).rejects.toThrow(
      'Twenty is unavailable',
    );
    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-1');
    expect(allo.fake.listCompanies()).toHaveLength(1);
  });

  it('should not give two companies of one job the same Allo company', async () => {
    const companyPushService = createCompanyPushService();

    await expect(
      companyPushService.findOrCreateAlloCompanyIdOrThrow({
        companyId: 'company-2',
        alloCompanyId: null,
        company: COMPANY,
      }),
    ).resolves.toBe('com-created-1');
    await expect(
      companyPushService.findOrCreateAlloCompanyIdOrThrow({
        companyId: COMPANY_ID,
        alloCompanyId: null,
        company: COMPANY,
      }),
    ).resolves.toBe('com-created-2');
  });

  it('should refuse a company search result without a name', async () => {
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/companies/search',
      respond: () => Response.json({ data: [{ id: 'com-1' }] }),
    });

    await expect(findOrCreateAlloCompanyId()).rejects.toBeInstanceOf(
      AlloInvalidResponseError,
    );
  });
});
