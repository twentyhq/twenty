import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { normalizePersonInstagramProfiles } =
  await import('src/logic-functions/utils/normalize-person-instagram-profiles.util');

const buildEvent = (primaryLinkUrl: string) => ({
  properties: {
    after: { id: 'person-1', instagramProfile: { primaryLinkUrl } },
  },
});

const READ_AT = '2026-12-17T10:00:00.123Z';

const mockStoredLink = (
  primaryLinkUrl: string,
  { updatedAt = READ_AT, primaryLinkLabel = '' } = {},
) =>
  mocks.query.mockResolvedValueOnce({
    people: {
      edges: [
        {
          node: {
            id: 'person-1',
            updatedAt,
            instagramProfile: {
              primaryLinkUrl,
              primaryLinkLabel,
              secondaryLinks: [],
            },
          },
        },
      ],
    },
  });

describe('normalizePersonInstagramProfiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rewrites the stored Instagram profile of the people whose link messages would not match', async () => {
    mockStoredLink('@ada');
    mocks.mutation.mockResolvedValueOnce({
      updatePeople: [{ id: 'person-1' }],
    });

    await expect(
      normalizePersonInstagramProfiles({
        events: [
          buildEvent('@ada'),
          {
            properties: {
              after: {
                id: 'person-2',
                instagramProfile: {
                  primaryLinkUrl: 'https://www.instagram.com/grace',
                },
              },
            },
          },
        ],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 1 });

    expect(mocks.query).toHaveBeenCalledExactlyOnceWith({
      people: expect.objectContaining({
        __args: { filter: { id: { in: ['person-1'] } }, first: 1 },
      }),
    });
    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: 'person-1' } },
              {
                updatedAt: {
                  gt: '2026-12-17T10:00:00.122Z',
                  lt: '2026-12-17T10:00:00.124Z',
                },
              },
            ],
          },
          data: {
            instagramProfile: {
              primaryLinkUrl: 'https://www.instagram.com/ada',
              primaryLinkLabel: '',
              secondaryLinks: [],
            },
          },
        },
        id: true,
      },
    });
  });

  it('keeps a link edited after a delayed event', async () => {
    mockStoredLink('https://www.instagram.com/grace');

    await expect(
      normalizePersonInstagramProfiles({ events: [buildEvent('@ada_old')] }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.query).toHaveBeenCalledOnce();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('reads again a person edited after the read, and keeps their edit', async () => {
    mockStoredLink('@ada');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    mockStoredLink('@ada', {
      updatedAt: '2026-12-17T10:00:01.500Z',
      primaryLinkLabel: 'Ada',
    });
    mocks.mutation.mockResolvedValueOnce({
      updatePeople: [{ id: 'person-1' }],
    });

    await expect(
      normalizePersonInstagramProfiles({ events: [buildEvent('@ada')] }),
    ).resolves.toEqual({ normalizedPersonCount: 1 });

    expect(mocks.mutation).toHaveBeenCalledTimes(2);
    expect(mocks.mutation).toHaveBeenLastCalledWith({
      updatePeople: expect.objectContaining({
        __args: {
          filter: {
            and: [
              { id: { eq: 'person-1' } },
              {
                updatedAt: {
                  gt: '2026-12-17T10:00:01.499Z',
                  lt: '2026-12-17T10:00:01.501Z',
                },
              },
            ],
          },
          data: {
            instagramProfile: {
              primaryLinkUrl: 'https://www.instagram.com/ada',
              primaryLinkLabel: 'Ada',
              secondaryLinks: [],
            },
          },
        },
      }),
    });
  });

  it('does not count a person whose link was normalized before the update', async () => {
    mockStoredLink('@ada');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    mockStoredLink('https://www.instagram.com/ada');

    await expect(
      normalizePersonInstagramProfiles({ events: [buildEvent('@ada')] }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.mutation).toHaveBeenCalledOnce();
  });

  it('gives up on a person edited before each update', async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      mockStoredLink('@ada');
      mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    }

    await expect(
      normalizePersonInstagramProfiles({ events: [buildEvent('@ada')] }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.mutation).toHaveBeenCalledTimes(3);
    expect(mocks.query).toHaveBeenCalledTimes(3);
  });
});
