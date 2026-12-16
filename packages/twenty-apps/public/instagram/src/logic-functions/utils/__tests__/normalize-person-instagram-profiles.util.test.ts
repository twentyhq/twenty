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

const mockStoredLink = (primaryLinkUrl: string) =>
  mocks.query.mockResolvedValueOnce({
    people: {
      edges: [
        {
          node: {
            id: 'person-1',
            instagramProfile: {
              primaryLinkUrl,
              primaryLinkLabel: '',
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
              { instagramProfile: { primaryLinkUrl: { eq: '@ada' } } },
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

  it('does not count a person whose link changed before the update', async () => {
    mockStoredLink('@ada');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });

    await expect(
      normalizePersonInstagramProfiles({ events: [buildEvent('@ada')] }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });
  });
});
