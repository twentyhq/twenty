import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeAllo } from 'src/logic-functions/services/__tests__/create-fake-allo';
import { createFakeTwenty } from 'src/logic-functions/services/__tests__/create-fake-twenty';
import { fakeLogicFunctionSdk } from 'src/logic-functions/services/__tests__/fake-logic-function-sdk';

const mocks = vi.hoisted(() => ({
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
  CoreApiClient: class CoreApiClient {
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

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false, nextAttempt: 2 }),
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
        unsavedAlloContactIdByPersonId: {},
        attempt: 2,
      },
    ]);
  });

  it('should hand the retry the contact ids it could not save, so people sharing a number get no second contact', async () => {
    twenty.fake.seed({
      collection: 'people',
      records: [{ ...buildPerson(2), phones: buildPerson(1).phones }],
    });
    mocks.mutation.mockImplementation(async (request) =>
      'createPeople' in request
        ? Promise.reject(new Error('Too Many Requests'))
        : twenty.fake.mutation(request),
    );
    vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(runJob()).resolves.toEqual(
      expect.objectContaining({ success: false, nextAttempt: 2 }),
    );

    const [retryPayload] = enqueuedPayloads();

    expect(retryPayload).toEqual(
      expect.objectContaining({
        personIds: ['person-1', 'person-2'],
        unsavedAlloContactIdByPersonId: {
          'person-1': 'per-created-1',
          'person-2': 'per-created-2',
        },
      }),
    );

    mocks.mutation.mockImplementation(twenty.fake.mutation);

    await expect(
      alloPushPeopleJobHandler({ ...retryPayload }),
    ).resolves.toEqual({ success: true, pushedPersonCount: 2 });
    expect(allo.fake.listPeople()).toHaveLength(2);
    expect(
      twenty.fake.list('people').map(({ alloContactId }) => alloContactId),
    ).toEqual(['per-created-1', 'per-created-2']);
  });

  it('should not update a carried contact that another person took during the retry delay', async () => {
    allo.fake.addPeople([
      { id: 'per-taken', name: 'Reception', numbers: ['+33612345670'] },
    ]);
    twenty.fake.seed({
      collection: 'people',
      records: [{ id: 'person-9', alloContactId: 'per-taken' }],
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    await alloPushPeopleJobHandler({
      chainId: 'chain-1',
      connectedAccountId: CONNECTION_ID,
      personIds: ['person-1'],
      unsavedAlloContactIdByPersonId: { 'person-1': 'per-taken' },
      attempt: 2,
    });

    expect(allo.fake.listPeople()).toContainEqual(
      expect.objectContaining({ id: 'per-taken', name: 'Reception' }),
    );
    expect(twenty.fake.list('people')).toContainEqual(
      expect.objectContaining({
        id: 'person-1',
        alloContactId: 'per-created-1',
      }),
    );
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
