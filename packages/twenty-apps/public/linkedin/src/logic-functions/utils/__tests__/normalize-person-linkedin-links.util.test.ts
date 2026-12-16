import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    mutation = mocks.mutation;
  },
}));

const { normalizePersonLinkedinLinks } =
  await import('src/logic-functions/utils/normalize-person-linkedin-links.util');

describe('normalizePersonLinkedinLinks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates only the people whose LinkedIn link Twenty would not match to their messages', async () => {
    await expect(
      normalizePersonLinkedinLinks({
        events: [
          {
            properties: {
              after: {
                id: 'person-1',
                linkedinLink: {
                  primaryLinkUrl: 'https://uk.linkedin.com/in/ada-lovelace',
                },
              },
            },
          },
          {
            properties: {
              after: {
                id: 'person-2',
                linkedinLink: {
                  primaryLinkUrl: 'https://www.linkedin.com/in/grace-hopper/',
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
            linkedinLink: {
              primaryLinkUrl: 'https://www.linkedin.com/in/ada-lovelace',
              secondaryLinks: undefined,
            },
          },
        },
        id: true,
      },
    });
  });
});
