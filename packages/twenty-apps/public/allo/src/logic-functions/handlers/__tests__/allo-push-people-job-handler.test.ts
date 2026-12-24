import { type CoreApiClient } from 'twenty-client-sdk/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ALLO_APPLICATION_VARIABLE_KEYS } from 'src/constants/allo-application-variables.constant';
import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

const mocks = vi.hoisted(() => ({
  coreApiClient: vi.fn(),
  query: vi.fn(),
  mutation: vi.fn(),
  metadataQuery: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', async (importOriginal) => {
  const { fakeLogicFunctionSdk: fakeSdk } =
    await import('src/logic-functions/services/__tests__/fake-logic-function-sdk');

  return {
    ...(await importOriginal<Record<string, unknown>>()),
    ...fakeSdk.module,
  };
});

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    constructor(options: ConstructorParameters<typeof CoreApiClient>[0]) {
      mocks.coreApiClient(options);
    }
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

vi.mock('twenty-client-sdk/metadata', () => ({
  MetadataApiClient: class MetadataApiClient {
    query = mocks.metadataQuery;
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
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'true');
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
    twenty.fake.seed({
      collection: 'companies',
      records: [{ id: 'company-1' }],
    });
    mocks.coreApiClient.mockReset();
    mocks.query.mockImplementation(twenty.fake.query);
    mocks.mutation.mockImplementation(twenty.fake.mutation);
    mocks.metadataQuery.mockReset();
    mocks.metadataQuery.mockResolvedValue({
      currentWorkspace: {
        workspaceUrls: {
          customUrl: null,
          subdomainUrl: 'https://acme.twenty.com/',
        },
      },
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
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

  it('should send people as the app, whatever the person who started it can see', async () => {
    await runJob();

    expect(mocks.coreApiClient).toHaveBeenCalled();
    expect(
      mocks.coreApiClient.mock.calls.every(
        ([options]) => options?.runAs === 'application',
      ),
    ).toBe(true);
  });

  it('should link each Allo contact to the person in Twenty', async () => {
    await runJob();

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({
        custom_attributes: {
          twenty: 'https://acme.twenty.com/object/person/person-1',
        },
      }),
      expect.objectContaining({
        custom_attributes: {
          twenty: 'https://acme.twenty.com/object/person/person-2',
        },
      }),
    ]);
  });

  it('should link a contact already in Allo when it is updated', async () => {
    allo.fake.addPeople([
      { id: 'per-existing', name: 'Old', numbers: ['+33612345671'] },
    ]);
    twenty.fake.seed({
      collection: 'people',
      records: [{ ...buildPerson(1), alloContactId: 'per-existing' }],
    });

    await runJob();

    expect(allo.fake.listPeople()).toContainEqual(
      expect.objectContaining({
        id: 'per-existing',
        name: 'Person 1',
        custom_attributes: {
          twenty: 'https://acme.twenty.com/object/person/person-1',
        },
      }),
    );
  });

  it('should take the contact off its Allo company when the person has none in Twenty', async () => {
    allo.fake.addPeople([
      {
        id: 'per-existing',
        name: 'Old',
        numbers: ['+33612345671'],
        company_id: 'com-1',
      },
    ]);
    twenty.fake.seed({
      collection: 'people',
      records: [
        { ...buildPerson(1), alloContactId: 'per-existing', company: null },
      ],
    });

    await runJob();

    expect(allo.fake.listPeople()).toContainEqual(
      expect.objectContaining({ id: 'per-existing', company_id: null }),
    );
  });

  it('should prefer the workspace custom URL for the link', async () => {
    mocks.metadataQuery.mockResolvedValue({
      currentWorkspace: {
        workspaceUrls: {
          customUrl: 'https://crm.acme.com',
          subdomainUrl: 'https://acme.twenty.com',
        },
      },
    });

    await runJob();

    expect(allo.fake.listPeople()).toContainEqual(
      expect.objectContaining({
        custom_attributes: {
          twenty: 'https://crm.acme.com/object/person/person-1',
        },
      }),
    );
  });

  it('should retry later, before saving anyone, when Allo is busy creating the Twenty field', async () => {
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/attributes',
      respond: () =>
        Response.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 }),
    });

    await expect(runJob()).resolves.toMatchObject({
      success: false,
      nextAttempt: 2,
    });
    expect(allo.fake.listPeople()).toEqual([]);
    expect(enqueuedPayloads()).toEqual([
      expect.objectContaining({ personIds: ['person-1', 'person-2'] }),
    ]);
  });

  it.each([
    {
      reason: 'the key may not create it',
      respond: () =>
        Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }),
    },
    {
      reason: 'the account is on the older contact model',
      respond: () =>
        Response.json({ error: { code: 'TEAM_NOT_FOUND' } }, { status: 404 }),
    },
    {
      reason: 'Allo answers without a field key',
      respond: () => Response.json({ data: {} }, { status: 201 }),
    },
  ])(
    'should still save the contacts, without a link, when $reason',
    async ({ respond }) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      allo.fake.answer({
        method: 'POST',
        path: '/v2/api/crm/attributes',
        respond,
      });

      await expect(runJob()).resolves.toEqual({
        success: true,
        pushedPersonCount: 2,
      });
      expect(allo.fake.listPeople()).toEqual([
        expect.not.objectContaining({ custom_attributes: expect.anything() }),
        expect.not.objectContaining({ custom_attributes: expect.anything() }),
      ]);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining('Allo refused the Twenty link field'),
      );
    },
  );

  it('should do nothing when none of the people are left in Twenty', async () => {
    twenty.fake = createFakeTwenty();
    mocks.query.mockImplementation(twenty.fake.query);
    const fetch = vi.fn(allo.fake.fetch);

    vi.stubGlobal('fetch', fetch);

    await expect(runJob()).resolves.toEqual({
      success: true,
      pushedPersonCount: 0,
    });
    expect(mocks.metadataQuery).not.toHaveBeenCalled();
    expect(
      fetch.mock.calls.some(([url]) => String(url).includes('/crm/')),
    ).toBe(false);
  });

  it('should still save the contacts, without a link, when the workspace has no URL', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    mocks.metadataQuery.mockResolvedValue({
      currentWorkspace: {
        workspaceUrls: { customUrl: null, subdomainUrl: '' },
      },
    });

    await runJob();

    expect(allo.fake.listPeople()).toEqual([
      expect.not.objectContaining({ custom_attributes: expect.anything() }),
      expect.not.objectContaining({ custom_attributes: expect.anything() }),
    ]);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('The workspace has no URL'),
    );
  });

  it('should retry later when the workspace URL cannot be read', async () => {
    mocks.metadataQuery.mockRejectedValue(new Error('Twenty is down'));

    await expect(runJob()).resolves.toMatchObject({
      success: false,
      nextAttempt: 2,
    });
    expect(allo.fake.listPeople()).toEqual([]);
  });

  it('should file people on the company created for the first of them, even before Allo can find it', async () => {
    const company = { id: 'company-1', name: 'Acme' };

    twenty.fake.seed({
      collection: 'people',
      records: [
        { ...buildPerson(1), company },
        { ...buildPerson(2), company },
      ],
    });
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/companies/search',
      respond: () => Response.json({ data: [] }),
    });

    await runJob();

    expect(allo.fake.listCompanies()).toEqual([
      expect.objectContaining({ id: 'com-created-1', name: 'Acme' }),
    ]);
    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ company_id: 'com-created-1' }),
      expect.objectContaining({ company_id: 'com-created-1' }),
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

  it('should still save the person, keeping their Allo company, when Allo refuses their Twenty company', async () => {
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
      expect.not.objectContaining({ company_id: expect.anything() }),
      expect.objectContaining({ name: 'Person 2' }),
    ]);
    expect(allo.fake.listPeople()[0]).toEqual(
      expect.objectContaining({ name: 'Person 1' }),
    );
  });

  it('should file people on the company already in Allo when Allo refuses its update', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const company = { id: 'company-1', alloCompanyId: 'com-1', name: 'Acme' };
    const respond = vi.fn(() =>
      Response.json({ error: { code: 'INVALID' } }, { status: 422 }),
    );

    allo.fake.addCompanies([{ id: 'com-1', name: 'Acme' }]);
    twenty.fake.seed({
      collection: 'people',
      records: [
        { ...buildPerson(1), company },
        { ...buildPerson(2), company },
      ],
    });
    allo.fake.answer({
      method: 'PUT',
      path: '/v2/api/crm/companies/com-1',
      respond,
    });

    await runJob();

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ name: 'Person 1', company_id: 'com-1' }),
      expect.objectContaining({ name: 'Person 2', company_id: 'com-1' }),
    ]);
    expect(respond).toHaveBeenCalledOnce();
  });

  it('should file the person on a new Allo company when the remembered one was deleted in Allo', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [
        {
          ...buildPerson(1),
          company: {
            id: 'company-1',
            alloCompanyId: 'com-deleted',
            name: 'Acme',
          },
        },
      ],
    });

    await runJob();

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({
        name: 'Person 1',
        company_id: 'com-created-1',
      }),
      expect.objectContaining({ name: 'Person 2' }),
    ]);
  });

  it('should stop without retrying when the key may not save companies', async () => {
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
        Response.json({ error: { code: 'FORBIDDEN' } }, { status: 403 }),
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false }),
    );
    expect(allo.fake.listPeople()).toEqual([]);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([]);
  });

  it('should retry the person later when Allo is busy finding their company', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [
        { ...buildPerson(1), company: { id: 'company-1', name: 'Acme' } },
      ],
    });
    allo.fake.answer({
      method: 'POST',
      path: '/v2/api/crm/companies/search',
      respond: () =>
        Response.json({ error: { code: 'RATE_LIMITED' } }, { status: 429 }),
    });

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false, nextAttempt: 2 }),
    );
    expect(allo.fake.listPeople()).toEqual([]);
    expect(enqueuedPayloads()).toEqual([
      expect.objectContaining({ personIds: ['person-1', 'person-2'] }),
    ]);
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
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false, nextAttempt: 2 }),
    );

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      `[allo] Could not push people to Allo connection ${CONNECTION_ID}: Allo POST /v2/api/crm/people answered HTTP 429 (RATE_LIMITED). Sent 1 people, attempt 2 of 10 is scheduled for the remaining 1`,
    );

    expect(allo.fake.listPeople()).toEqual([
      expect.objectContaining({ name: 'Person 1' }),
    ]);
    expect(twenty.fake.list('people')).toContainEqual(
      expect.objectContaining({
        id: 'person-1',
        alloContactId: 'per-created-1',
      }),
    );
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.objectContaining({ delayMs: 15_000 }),
    ]);
    expect(fakeLogicFunctionSdk.enqueuedJobs).toEqual([
      expect.not.objectContaining({ limiter: expect.anything() }),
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

  it('should say in the app logs who was skipped for lack of a country code, and how many were sent', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [
        buildPerson(1),
        {
          ...buildPerson(2),
          phones: {
            primaryPhoneNumber: '612345672',
            primaryPhoneCallingCode: '',
          },
        },
      ],
    });
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await runJob();

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      `[allo] Skipped person ${buildPerson(2).id}: no name, or no phone number with a country code`,
    );
    expect(log).toHaveBeenCalledExactlyOnceWith(
      `[allo] Sent 1 of 2 people to Allo connection ${CONNECTION_ID}`,
    );
  });

  it('should send nobody queued before the contact sync was turned off', async () => {
    vi.stubEnv(ALLO_APPLICATION_VARIABLE_KEYS.isContactSyncEnabled, 'false');

    await expect(runJob()).resolves.toEqual({
      success: true,
      pushedPersonCount: 0,
    });
    expect(allo.fake.listPeople()).toEqual([]);
  });
});
