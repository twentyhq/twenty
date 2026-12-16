import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
  },
}));

const { findPersonIdsByInstagramHandle } =
  await import('src/logic-functions/utils/find-person-ids-by-instagram-handle.util');

const buildPerson = (
  id: string,
  primaryLinkUrl: string | null,
  secondaryLinkUrls: string[] = [],
) => ({
  node: {
    id,
    instagramProfile: {
      primaryLinkUrl,
      secondaryLinks: secondaryLinkUrls.map((url) => ({ url })),
    },
  },
});

describe('findPersonIdsByInstagramHandle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('finds the people whose Instagram profile is the handle, however it was typed', async () => {
    mocks.query.mockResolvedValue({
      people: {
        edges: [
          buildPerson('typed-person', 'Instagram.com/Ada_Lovelace/'),
          buildPerson(
            'full-url-person',
            'https://www.instagram.com/ada_lovelace?igsh=x',
          ),
          buildPerson(
            'other-person',
            'https://www.instagram.com/ada_lovelace2',
          ),
        ],
      },
    });

    await expect(
      findPersonIdsByInstagramHandle('https://www.instagram.com/ada_lovelace'),
    ).resolves.toEqual(['typed-person', 'full-url-person']);
  });

  it('finds a person who has the profile among their secondary links', async () => {
    mocks.query.mockResolvedValue({
      people: {
        edges: [
          buildPerson('secondary-person', 'https://www.instagram.com/brand', [
            'https://www.instagram.com/ada_lovelace/',
          ]),
          buildPerson('prefix-person', null, [
            'https://www.instagram.com/ada_lovelace2',
          ]),
        ],
      },
    });

    await expect(
      findPersonIdsByInstagramHandle('https://www.instagram.com/ada_lovelace'),
    ).resolves.toEqual(['secondary-person']);
    expect(mocks.query.mock.calls[0][0].people.__args.filter.or).toContainEqual(
      {
        instagramProfile: {
          secondaryLinks: { ilike: '%instagram.com/ada\\_lovelace%' },
        },
      },
    );
  });

  it('escapes the underscore so it does not match any character', async () => {
    mocks.query.mockResolvedValue({ people: { edges: [] } });

    await findPersonIdsByInstagramHandle('@ada_lovelace');

    expect(mocks.query.mock.calls[0][0].people.__args.filter.or[0]).toEqual({
      instagramProfile: {
        primaryLinkUrl: { ilike: '%instagram.com/ada\\_lovelace' },
      },
    });
  });

  it('looks nobody up for a handle that is no Instagram username', async () => {
    await expect(
      findPersonIdsByInstagramHandle('not a username'),
    ).resolves.toEqual([]);
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
