import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    mutation = mocks.mutation;
  },
}));

const { normalizePersonMessengerProfiles } =
  await import('src/logic-functions/utils/normalize-person-messenger-profiles.util');

describe('normalizePersonMessengerProfiles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates only the people whose Messenger profile is not a facebook.com link', async () => {
    await expect(
      normalizePersonMessengerProfiles({
        events: [
          {
            properties: {
              after: {
                id: 'person-1',
                messengerProfile: { primaryLinkUrl: 'm.me/ada' },
              },
            },
          },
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

    expect(mocks.mutation).toHaveBeenCalledExactlyOnceWith({
      updatePerson: {
        __args: {
          id: 'person-1',
          data: {
            messengerProfile: {
              primaryLinkUrl: 'https://www.facebook.com/ada',
              secondaryLinks: undefined,
            },
          },
        },
        id: true,
      },
    });
  });
});
