import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';
import { AlloApiService } from 'src/logic-functions/services/allo-api.service';
import { AlloCompanyPushService } from 'src/logic-functions/services/allo-company-push.service';
import { AlloInvalidResponseError } from 'src/logic-functions/types/allo-invalid-response-error';
import { getAlloCompanyIdKey } from 'src/logic-functions/utils/get-allo-company-id-key.util';
import { getAlloCompanyOwnerKey } from 'src/logic-functions/utils/get-allo-company-owner-key.util';

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = 'connection-1';
const COMPANY_ID = 'company-1';
const COMPANY = { name: 'Acme', website: 'https://acme.com' };
const COMPANY_KEY = getAlloCompanyIdKey({
  connectedAccountId: CONNECTION_ID,
  companyId: COMPANY_ID,
});

const getOwnerKey = (alloCompanyId: string) =>
  getAlloCompanyOwnerKey({ connectedAccountId: CONNECTION_ID, alloCompanyId });

const allo = { fake: createFakeAllo() };

const findOrCreateAlloCompanyId = (companyId = COMPANY_ID) =>
  new AlloCompanyPushService({
    connectedAccountId: CONNECTION_ID,
    alloApiService: new AlloApiService(API_KEY),
  }).findOrCreateAlloCompanyIdOrThrow({ companyId, company: COMPANY });

describe('AlloCompanyPushService', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);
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
    expect(fakeLogicFunctionSdk.values.get(COMPANY_KEY)).toBe('com-created-1');
    expect(fakeLogicFunctionSdk.values.get(getOwnerKey('com-created-1'))).toBe(
      COMPANY_ID,
    );
  });

  it('should find or create the company again when Allo no longer has the remembered one', async () => {
    fakeLogicFunctionSdk.values.set(COMPANY_KEY, 'com-deleted');

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-1');
    expect(fakeLogicFunctionSdk.values.get(COMPANY_KEY)).toBe('com-created-1');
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
    fakeLogicFunctionSdk.values.set(getOwnerKey('com-taken'), 'company-2');

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-created-2');
  });

  it('should reuse its own company when its id was not remembered', async () => {
    allo.fake.addCompanies([{ id: 'com-own', name: 'Acme' }]);
    fakeLogicFunctionSdk.values.set(getOwnerKey('com-own'), COMPANY_ID);

    await expect(findOrCreateAlloCompanyId()).resolves.toBe('com-own');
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
