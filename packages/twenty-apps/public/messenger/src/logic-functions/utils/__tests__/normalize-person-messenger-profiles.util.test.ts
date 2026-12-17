import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { normalizePersonMessengerProfiles } =
  await import('src/logic-functions/utils/normalize-person-messenger-profiles.util');

const buildEvent = (primaryLinkUrl: string) => ({
  properties: {
    after: { id: 'person-1', messengerProfile: { primaryLinkUrl } },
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
            messengerProfile: {
              primaryLinkUrl,
              primaryLinkLabel,
              secondaryLinks: [],
            },
          },
        },
      ],
    },
  });

describe('normalizePersonMessengerProfiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rewrites the stored Messenger profile of the people whose link messages would not match', async () => {
    mockStoredLink('m.me/ada');
    mocks.mutation.mockResolvedValueOnce({
      updatePeople: [{ id: 'person-1' }],
    });

    await expect(
      normalizePersonMessengerProfiles({
        events: [
          buildEvent('m.me/ada'),
          {
            properties: {
              after: {
                id: 'person-2',
                messengerProfile: {
                  primaryLinkUrl: 'https://www.facebook.com/grace',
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
            messengerProfile: {
              primaryLinkUrl: 'https://www.facebook.com/ada',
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
    mockStoredLink('https://www.facebook.com/grace');

    await expect(
      normalizePersonMessengerProfiles({
        events: [buildEvent('m.me/ada.old')],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.query).toHaveBeenCalledOnce();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('reads again a person edited after the read, and keeps their edit', async () => {
    mockStoredLink('m.me/ada');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    mockStoredLink('m.me/ada', {
      updatedAt: '2026-12-17T10:00:01.500Z',
      primaryLinkLabel: 'Ada',
    });
    mocks.mutation.mockResolvedValueOnce({
      updatePeople: [{ id: 'person-1' }],
    });

    await expect(
      normalizePersonMessengerProfiles({ events: [buildEvent('m.me/ada')] }),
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
            messengerProfile: {
              primaryLinkUrl: 'https://www.facebook.com/ada',
              primaryLinkLabel: 'Ada',
              secondaryLinks: [],
            },
          },
        },
      }),
    });
  });

  it('does not count a person whose link was normalized before the update', async () => {
    mockStoredLink('m.me/ada');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    mockStoredLink('https://www.facebook.com/ada');

    await expect(
      normalizePersonMessengerProfiles({ events: [buildEvent('m.me/ada')] }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.mutation).toHaveBeenCalledOnce();
  });

  it('gives up on a person edited before each update', async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      mockStoredLink('m.me/ada');
      mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    }

    await expect(
      normalizePersonMessengerProfiles({ events: [buildEvent('m.me/ada')] }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.mutation).toHaveBeenCalledTimes(3);
    expect(mocks.query).toHaveBeenCalledTimes(3);
  });
});
