import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
  },
}));

const { findPersonIdsByMessengerHandle } =
  await import('src/logic-functions/utils/find-person-ids-by-messenger-handle.util');

const buildPerson = (
  id: string,
  primaryLinkUrl: string | null,
  secondaryLinkUrls: string[] = [],
) => ({
  node: {
    id,
    messengerProfile: {
      primaryLinkUrl,
      secondaryLinks: secondaryLinkUrls.map((url) => ({ url })),
    },
  },
});

describe('findPersonIdsByMessengerHandle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('finds the people whose Messenger profile is the handle, however it was typed', async () => {
    mocks.query.mockResolvedValue({
      people: {
        edges: [
          buildPerson('typed-person', 'Facebook.com/Ada.Lovelace/'),
          buildPerson(
            'full-url-person',
            'https://www.facebook.com/ada.lovelace?ref=x',
          ),
          buildPerson('other-person', 'https://www.facebook.com/ada.lovelace2'),
        ],
      },
    });

    await expect(
      findPersonIdsByMessengerHandle('https://www.facebook.com/ada.lovelace'),
    ).resolves.toEqual(['typed-person', 'full-url-person']);
  });

  it('finds a person who has the profile among their secondary links', async () => {
    mocks.query.mockResolvedValue({
      people: {
        edges: [
          buildPerson('secondary-person', 'https://www.facebook.com/brand', [
            'https://www.facebook.com/ada.lovelace/',
          ]),
          buildPerson('prefix-person', null, [
            'https://www.facebook.com/ada.lovelace2',
          ]),
        ],
      },
    });

    await expect(
      findPersonIdsByMessengerHandle('https://www.facebook.com/ada.lovelace'),
    ).resolves.toEqual(['secondary-person']);
    expect(mocks.query.mock.calls[0][0].people.__args.filter.or).toContainEqual(
      {
        messengerProfile: {
          secondaryLinks: { ilike: '%facebook.com/ada.lovelace%' },
        },
      },
    );
  });

  it('escapes the underscore so it does not match any character', async () => {
    mocks.query.mockResolvedValue({ people: { edges: [] } });

    await findPersonIdsByMessengerHandle('@ada.lovelace');

    expect(mocks.query.mock.calls[0][0].people.__args.filter.or[0]).toEqual({
      messengerProfile: {
        primaryLinkUrl: { ilike: '%facebook.com/ada.lovelace' },
      },
    });
  });

  it('finds a person whose profile is stored as a Messenger conversation link', async () => {
    mocks.query.mockResolvedValue({
      people: {
        edges: [
          buildPerson(
            'messenger-link-person',
            'https://www.messenger.com/t/123',
          ),
        ],
      },
    });

    await expect(findPersonIdsByMessengerHandle('123')).resolves.toEqual([
      'messenger-link-person',
    ]);
    expect(mocks.query.mock.calls[0][0].people.__args.filter.or).toContainEqual(
      {
        messengerProfile: { primaryLinkUrl: { ilike: '%messenger.com/t/123' } },
      },
    );
  });

  it('finds a person whose numeric profile link has the id after other parameters', async () => {
    mocks.query.mockResolvedValue({
      people: {
        edges: [
          buildPerson(
            'numeric-person',
            'https://www.facebook.com/profile.php?ref=bookmarks&id=123',
          ),
        ],
      },
    });

    await expect(findPersonIdsByMessengerHandle('123')).resolves.toEqual([
      'numeric-person',
    ]);
    expect(mocks.query.mock.calls[0][0].people.__args.filter.or).toContainEqual(
      {
        messengerProfile: {
          primaryLinkUrl: { ilike: '%facebook.com/profile.php?%id=123' },
        },
      },
    );
  });

  it('looks nobody up for a handle that is no Messenger username', async () => {
    await expect(
      findPersonIdsByMessengerHandle('not a username'),
    ).resolves.toEqual([]);
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
