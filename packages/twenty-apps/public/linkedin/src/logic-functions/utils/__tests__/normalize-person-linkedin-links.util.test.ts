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
            linkedinLink: {
              primaryLinkUrl,
              primaryLinkLabel,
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
                updatedAt: {
                  gt: '2026-12-17T10:00:00.122Z',
                  lt: '2026-12-17T10:00:00.124Z',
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

  it('reads again a person edited after the read, and keeps their edit', async () => {
    mockStoredLink('https://uk.linkedin.com/in/ada-lovelace');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    mockStoredLink('https://uk.linkedin.com/in/ada-lovelace', {
      updatedAt: '2026-12-17T10:00:01.500Z',
      primaryLinkLabel: 'Ada',
    });
    mocks.mutation.mockResolvedValueOnce({
      updatePeople: [{ id: 'person-1' }],
    });

    await expect(
      normalizePersonLinkedinLinks({
        events: [buildEvent('https://uk.linkedin.com/in/ada-lovelace')],
      }),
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
            linkedinLink: {
              primaryLinkUrl: 'https://www.linkedin.com/in/ada-lovelace',
              primaryLinkLabel: 'Ada',
              secondaryLinks: [],
            },
          },
        },
      }),
    });
  });

  it('does not count a person whose link was normalized before the update', async () => {
    mockStoredLink('https://uk.linkedin.com/in/ada-lovelace');
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    mockStoredLink('https://www.linkedin.com/in/ada-lovelace');

    await expect(
      normalizePersonLinkedinLinks({
        events: [buildEvent('https://uk.linkedin.com/in/ada-lovelace')],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.mutation).toHaveBeenCalledOnce();
  });

  it('gives up on a person edited before each update', async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      mockStoredLink('https://uk.linkedin.com/in/ada-lovelace');
      mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });
    }

    await expect(
      normalizePersonLinkedinLinks({
        events: [buildEvent('https://uk.linkedin.com/in/ada-lovelace')],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.mutation).toHaveBeenCalledTimes(3);
    expect(mocks.query).toHaveBeenCalledTimes(3);
  });
});
