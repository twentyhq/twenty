import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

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

const { alloPushPeopleJobHandler } =
  await import('src/logic-functions/handlers/allo-push-people-job-handler');

const API_KEY = 'ak_live_test_key';
const CONNECTION_ID = 'connection-1';

const buildPerson = (index: number) => ({
  id: `person-${index}`,
  name: { firstName: `Person ${index}`, lastName: 'Doe' },
  jobTitle: null,
  emails: null,
  phones: {
    primaryPhoneCallingCode: '+33',
    primaryPhoneNumber: `61234567${index}`,
    additionalPhones: [],
  },
});

const allo = { fake: createFakeAllo() };
const twenty = { fake: createFakeTwenty() };

const enqueuedPayloads = () =>
  fakeLogicFunctionSdk.enqueuedJobs.flatMap(({ jobs }) =>
    (jobs ?? []).map(({ payload }) => payload),
  );

describe('alloPushPeopleJobHandler', () => {
  beforeEach(() => {
    fakeLogicFunctionSdk.reset();
    fakeLogicFunctionSdk.setConnection({
      id: CONNECTION_ID,
      accessToken: API_KEY,
    });
    allo.fake = createFakeAllo();
    allo.fake.addApiKey({ apiKey: API_KEY, scopes: [], team: null });
    vi.stubGlobal('fetch', allo.fake.fetch);
    twenty.fake = createFakeTwenty();
    twenty.fake.seed({
      collection: 'people',
      records: [buildPerson(1), buildPerson(2)],
    });
    mocks.query.mockImplementation(twenty.fake.query);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const runJob = (attempt = 1) =>
    alloPushPeopleJobHandler({
      chainId: 'chain-1',
      connectedAccountId: CONNECTION_ID,
      personIds: ['person-1', 'person-2'],
      attempt,
    });

  it('should save each person as an Allo contact', async () => {
    await expect(runJob()).resolves.toEqual({
      success: true,
      pushedPersonCount: 2,
    });

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ name: 'Person 1', numbers: ['+33612345671'] }),
      expect.objectContaining({ name: 'Person 2', numbers: ['+33612345672'] }),
    ]);
  });

  it('should file people on their Allo company, creating it once', async () => {
    const company = {
      id: 'company-1',
      name: 'Acme',
      domainName: { primaryLinkUrl: 'acme.com' },
    };

    twenty.fake.seed({
      collection: 'people',
      records: [
        { ...buildPerson(1), company },
        { ...buildPerson(2), company },
      ],
    });

    await runJob();

    expect(allo.fake.listCompanies()).toEqual([
      { id: 'com-created-1', name: 'Acme', website: 'acme.com' },
    ]);
    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ company_id: 'com-created-1' }),
      expect.objectContaining({ company_id: 'com-created-1' }),
    ]);
  });

  it('should still save the person when Allo refuses their company', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    twenty.fake.seed({
      collection: 'people',
      records: [
        { ...buildPerson(1), company: { id: 'company-1', name: 'Acme' } },
      ],
    });
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/companies',
      respond: () =>
        Response.json({ error: { code: 'INVALID' } }, { status: 400 }),
    });

    await runJob();

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ name: 'Person 1', company_id: null }),
      expect.objectContaining({ name: 'Person 2' }),
    ]);
  });

  it('should save the person without a company Allo no longer has, and look it up again next time', async () => {
    const companyKey = `allo-company-id:${CONNECTION_ID}:company-1`;
    const createRequests = { count: 0 };

    twenty.fake.seed({
      collection: 'people',
      records: [
        { ...buildPerson(1), company: { id: 'company-1', name: 'Acme' } },
      ],
    });
    fakeLogicFunctionSdk.values.set(companyKey, 'com-deleted');
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/people',
      respond: () => {
        createRequests.count += 1;

        return createRequests.count === 1
          ? Response.json(
              { error: { code: 'COMPANY_NOT_FOUND' } },
              { status: 404 },
            )
          : undefined;
      },
    });

    await runJob();

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ name: 'Person 1', company_id: null }),
      expect.objectContaining({ name: 'Person 2' }),
    ]);
    expect(fakeLogicFunctionSdk.values.has(companyKey)).toBe(false);
  });

  it('should retry later only the people not pushed yet when Allo is busy', async () => {
    const createRequests = { count: 0 };

    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/people',
      respond: () => {
        createRequests.count += 1;

        return createRequests.count === 2
          ? Response.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 })
          : undefined;
      },
    });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false, nextAttempt: 2 }),
    );

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ name: 'Person 1' }),
    ]);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({ delayMs: 15_000 }),
    ]);
    expect(enqueuedPayloads()).toEqual([
      {
        chainId: 'chain-1',
        connectedAccountId: CONNECTION_ID,
        personIds: ['person-2'],
        attempt: 2,
      },
    ]);
  });

  it('should wait twice as long on each attempt, so a large import drains', async () => {
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/people',
      respond: () =>
        Response.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 }),
    });
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    await runJob(3);

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({ delayMs: 60_000 }),
    ]);
  });

  it('should stop without retrying when the key may not save contacts', async () => {
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/people',
      respond: () =>
        Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }),
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false }),
    );

    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });

  it('should skip a person Allo refuses and push the others', async () => {
    const createRequests = { count: 0 };

    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/people',
      respond: () => {
        createRequests.count += 1;

        return createRequests.count === 1
          ? Response.json(
              { error: { code: 'INVALID_PHONE_NUMBER' } },
              { status: 400 },
            )
          : undefined;
      },
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual({
      success: true,
      pushedPersonCount: 1,
    });
  });
});
