import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { normalizePersonLinkedinLinks } =
  await import('src/logic-functions/utils/normalize-person-linkedin-links.util');

const buildEvent = (primaryLinkUrl: string) => ({
  properties: { after: { id: 'person-1', linkedinLink: { primaryLinkUrl } } },
});

const mockStoredLink = (primaryLinkUrl: string) =>
  mocks.query.mockResolvedValueOnce({
    people: {
      edges: [
        {
          node: {
            id: 'person-1',
            linkedinLink: {
              primaryLinkUrl,
              primaryLinkLabel: '',
              secondaryLinks: [],
            },
          },
        },
      ],
    },
  });

describe('normalizePersonLinkedinLinks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rewrites the stored LinkedIn link of the people whose link messages would not match', async () => {
    mockStoredLink('https://uk.linkedin.com/in/ada-lovelace');
    mocks.mutation.mockResolvedValueOnce({
      updatePeople: [{ id: 'person-1' }],
    });

    await expect(
      normalizePersonLinkedinLinks({
        events: [
          buildEvent('https://uk.linkedin.com/in/ada-lovelace'),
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
                linkedinLink: {
                  primaryLinkUrl: {
                    eq: 'https://uk.linkedin.com/in/ada-lovelace',
                  },
                },
              },
            ],
          },
          data: {
            linkedinLink: {
              primaryLinkUrl: 'https://www.linkedin.com/in/ada-lovelace',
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
    mockStoredLink('https://www.linkedin.com/in/grace-hopper/');

    await expect(
      normalizePersonLinkedinLinks({
        events: [buildEvent('https://uk.linkedin.com/in/ada-old')],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.query).toHaveBeenCalledOnce();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('does not count a person whose link changed before the update', async () => {
    mockStoredLink('https://uk.linkedin.com/in/ada-lovelace');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });

    await expect(
      normalizePersonLinkedinLinks({
        events: [buildEvent('https://uk.linkedin.com/in/ada-lovelace')],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });
  });
});
