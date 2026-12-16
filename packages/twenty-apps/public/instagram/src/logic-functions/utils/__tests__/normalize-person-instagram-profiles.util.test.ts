import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    mutation = mocks.mutation;
  },
}));

const { normalizePersonInstagramProfiles } =
  await import('src/logic-functions/utils/normalize-person-instagram-profiles.util');

describe('normalizePersonInstagramProfiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates only the people whose Instagram profile is not an instagram.com link', async () => {
    await expect(
      normalizePersonInstagramProfiles({
        events: [
          {
            properties: {
              after: {
                id: 'person-1',
                instagramProfile: { primaryLinkUrl: '@ada' },
              },
            },
          },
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

    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      updatePerson: {
        __args: {
          id: 'person-1',
          data: {
            instagramProfile: {
              primaryLinkUrl: 'https://www.instagram.com/ada',
              secondaryLinks: undefined,
            },
          },
        },
        id: true,
      },
    });
  });
});
