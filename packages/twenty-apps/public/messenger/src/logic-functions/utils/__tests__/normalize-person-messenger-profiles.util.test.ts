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

const mockStoredLink = (primaryLinkUrl: string) =>
  mocks.query.mockResolvedValueOnce({
    people: {
      edges: [
        {
          node: {
            id: 'person-1',
            messengerProfile: {
              primaryLinkUrl,
              primaryLinkLabel: '',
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
              { messengerProfile: { primaryLinkUrl: { eq: 'm.me/ada' } } },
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

  it('does not count a person whose link changed before the update', async () => {
    mockStoredLink('m.me/ada');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });

    await expect(
      normalizePersonMessengerProfiles({ events: [buildEvent('m.me/ada')] }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });
  });
});
