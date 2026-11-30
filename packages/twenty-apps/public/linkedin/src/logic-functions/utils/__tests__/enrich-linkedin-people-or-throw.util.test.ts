import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const clientRunAs: unknown[] = [];

  return {
    clientRunAs,
    kvStore: new Map<string, unknown>(),
    listConnections: vi.fn(),
    query: vi.fn(),
    mutation: vi.fn(),
    getUnipileUser: vi.fn(),
  };
});

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
  kv: {
    get: async (key: string) => mocks.kvStore.get(key) ?? null,
    set: async (key: string, value: unknown) => {
      mocks.kvStore.set(key, value);
    },
  },
}));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    constructor(options: { runAs?: unknown }) {
      mocks.clientRunAs.push(options.runAs);
    }

    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

const { enrichLinkedinPeopleOrThrow } =
  await import('src/logic-functions/utils/enrich-linkedin-people-or-throw.util');
const { getLinkedinEnrichedPersonKey } =
  await import('src/logic-functions/utils/get-linkedin-enriched-person-key.util');
const { getLinkedinConnectionKvKey } =
  await import('src/logic-functions/utils/get-linkedin-connection-kv-key.util');
const { LinkedinEnrichmentUnavailableError } =
  await import('src/logic-functions/utils/linkedin-enrichment-unavailable-error.util');
const { UnipileRateLimitError } =
  await import('src/unipile/utils/request-unipile.util');

const ADA_CONNECTION = {
  id: 'ada-connection-id',
  name: 'Ada Lovelace',
  userWorkspaceId: 'ada-user-workspace-id',
  externalAccountId: 'ada-unipile-account',
};

const GRACE_CONNECTION = {
  id: 'grace-connection-id',
  name: 'Grace Hopper',
  userWorkspaceId: 'grace-user-workspace-id',
  externalAccountId: 'grace-unipile-account',
};

const EMPTY_PRIYA = {
  id: 'priya-id',
  jobTitle: null,
  emails: null,
  phones: null,
  linkedinLink: { primaryLinkUrl: 'https://www.linkedin.com/in/priya-raman' },
};

const mockPeople = (people: Record<string, unknown>[]) =>
  mocks.query.mockResolvedValue({
    people: { edges: people.map((node) => ({ node })) },
  });

const enrich = ({
  personIds = ['priya-id'],
  userWorkspaceId = null,
  deadlineAtMs = Date.now() + 60_000,
}: {
  personIds?: string[];
  userWorkspaceId?: string | null;
  deadlineAtMs?: number;
} = {}) =>
  enrichLinkedinPeopleOrThrow({
    personIds,
    accountScope:
      userWorkspaceId === null
        ? { kind: 'WORKSPACE' }
        : { kind: 'MEMBER', userWorkspaceId },
    deadlineAtMs,
  });

describe('enrichLinkedinPeopleOrThrow', () => {
  beforeEach(() => {
    mocks.kvStore.clear();
    mocks.clientRunAs.length = 0;
    mocks.listConnections
      .mockReset()
      .mockResolvedValue([ADA_CONNECTION, GRACE_CONNECTION]);
    mocks.query.mockReset();
    mocks.mutation
      .mockReset()
      .mockResolvedValue({ updatePeople: [{ id: 'priya-id' }] });
    mocks.getUnipileUser.mockReset().mockResolvedValue({
      specifics: { experience: [{ job_title: 'Staff Engineer' }] },
      emails: ['priya@example.com'],
    });
  });

  it('fills the empty fields of a person from their LinkedIn link', async () => {
    mockPeople([EMPTY_PRIYA]);

    await expect(enrich()).resolves.toEqual({
      enrichedCount: 1,
      results: [
        {
          personId: 'priya-id',
          status: 'ENRICHED',
          updatedFields: ['jobTitle', 'email'],
        },
      ],
    });
    expect(mocks.getUnipileUser).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'ada-unipile-account',
        userId: 'priya-raman',
      }),
    );
  });

  it("reads and writes people with the requesting member's permissions", async () => {
    mockPeople([EMPTY_PRIYA]);

    await enrich({ userWorkspaceId: 'ada-user-workspace-id' });

    expect(mocks.clientRunAs.length).toBeGreaterThan(1);
    expect(mocks.clientRunAs).not.toContain('application');
  });

  it('keeps a person enrichable when the member cannot update people', async () => {
    mockPeople([EMPTY_PRIYA]);
    mocks.mutation.mockRejectedValue(new Error('Forbidden resource'));

    const { results } = await enrich({
      userWorkspaceId: 'ada-user-workspace-id',
    });

    expect(results[0].status).toBe('FAILED');
    expect(mocks.kvStore.has(getLinkedinEnrichedPersonKey('priya-id'))).toBe(
      false,
    );
  });

  it('skips an account whose LinkedIn login failed for a healthy one', async () => {
    mocks.listConnections.mockResolvedValue([
      { ...ADA_CONNECTION, authFailedAt: '2026-11-29T10:00:00.000Z' },
      GRACE_CONNECTION,
    ]);
    mockPeople([EMPTY_PRIYA]);

    const { results } = await enrich();

    expect(results[0].status).toBe('ENRICHED');
    expect(mocks.getUnipileUser).toHaveBeenCalledTimes(1);
    expect(mocks.getUnipileUser).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'grace-unipile-account' }),
    );
  });

  it('skips people with nothing to fill or no LinkedIn link, without a lookup', async () => {
    mockPeople([
      {
        ...EMPTY_PRIYA,
        jobTitle: 'CTO',
        emails: { primaryEmail: 'priya@example.com' },
        phones: { primaryPhoneNumber: '+33600000000' },
      },
      { ...EMPTY_PRIYA, id: 'omar-id', linkedinLink: null },
    ]);

    const { results } = await enrich({
      personIds: ['priya-id', 'omar-id', 'missing-id'],
    });

    expect(results.map(({ status }) => status)).toEqual([
      'NO_EMPTY_FIELD',
      'NO_LINKEDIN_PROFILE',
      'NOT_FOUND',
    ]);
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('uses only the requesting member accounts', async () => {
    mockPeople([EMPTY_PRIYA]);

    await enrich({ userWorkspaceId: 'grace-user-workspace-id' });

    expect(mocks.getUnipileUser).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'grace-unipile-account' }),
    );
  });

  it('skips accounts with enrichment turned off', async () => {
    mocks.kvStore.set(
      getLinkedinConnectionKvKey({
        kind: 'settings',
        connectedAccountId: ADA_CONNECTION.id,
      }),
      { isPersonEnrichmentEnabled: false },
    );
    mockPeople([EMPTY_PRIYA]);

    await enrich();

    expect(mocks.getUnipileUser).toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'grace-unipile-account' }),
    );
  });

  it('fails when no account has enrichment turned on', async () => {
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION]);
    mocks.kvStore.set(
      getLinkedinConnectionKvKey({
        kind: 'settings',
        connectedAccountId: ADA_CONNECTION.id,
      }),
      { isPersonEnrichmentEnabled: false },
    );

    await expect(enrich()).rejects.toBeInstanceOf(
      LinkedinEnrichmentUnavailableError,
    );
  });

  it('moves to the next account once one used its lookups', async () => {
    mockPeople([EMPTY_PRIYA]);
    mocks.getUnipileUser.mockRejectedValueOnce(
      new UnipileRateLimitError('limit reached', 60),
    );

    const { results } = await enrich();

    expect(results[0].status).toBe('ENRICHED');
    expect(mocks.getUnipileUser).toHaveBeenLastCalledWith(
      expect.objectContaining({ accountId: 'grace-unipile-account' }),
    );
  });

  it('reports the people left once every account used its lookups', async () => {
    mockPeople([EMPTY_PRIYA]);
    mocks.getUnipileUser.mockRejectedValue(
      new UnipileRateLimitError('limit reached', 60),
    );

    const { results } = await enrich();

    expect(results[0].status).toBe('LOOKUP_LIMIT_REACHED');
  });

  it('leaves the people past the per-call limit unprocessed', async () => {
    const personIds = Array.from({ length: 21 }, (_, index) => `p-${index}`);

    mockPeople(personIds.map((id) => ({ ...EMPTY_PRIYA, id })));

    const { results } = await enrich({ personIds });

    expect(results[results.length - 1].status).toBe('NOT_PROCESSED');
    expect(mocks.getUnipileUser).toHaveBeenCalledTimes(20);
  });
});
