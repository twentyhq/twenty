import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
  },
}));

const { findPersonIdByMessengerUserName } =
  await import('src/logic-functions/utils/find-person-id-by-messenger-user-name.util');

const givePeople = (
  people: {
    id: string;
    firstName: string;
    lastName: string;
    primaryLinkUrl?: string;
    secondaryLinkUrl?: string;
  }[],
) =>
  mocks.query.mockResolvedValue({
    people: {
      edges: people.map(
        ({ id, firstName, lastName, primaryLinkUrl, secondaryLinkUrl }) => ({
          node: {
            id,
            name: { firstName, lastName },
            messengerProfile: {
              primaryLinkUrl: primaryLinkUrl ?? '',
              secondaryLinks: secondaryLinkUrl
                ? [{ url: secondaryLinkUrl }]
                : [],
            },
          },
        }),
      ),
    },
  });

describe('findPersonIdByMessengerUserName', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches the only person with the same first and last name, ignoring case, accents and spacing', async () => {
    givePeople([
      { id: 'thomas', firstName: 'Thomas', lastName: 'Des Francs' },
      { id: 'other', firstName: 'Thomas', lastName: 'Dupont' },
    ]);

    await expect(
      findPersonIdByMessengerUserName({
        display_name: 'thomas  des francs',
        public_identifier: 'thomasdf',
      }),
    ).resolves.toBe('thomas');
    expect(mocks.query.mock.calls[0][0].people.__args.filter).toEqual({
      name: { firstName: { ilike: 'thomas%' } },
    });
  });

  it('matches accented names and escapes the search', async () => {
    givePeople([{ id: 'daphne', firstName: 'Daphné', lastName: 'Müller' }]);

    await expect(
      findPersonIdByMessengerUserName({ display_name: 'Daphne Muller' }),
    ).resolves.toBe('daphne');

    givePeople([]);
    await findPersonIdByMessengerUserName({ display_name: 'Ana_% Lima' });
    expect(mocks.query.mock.calls[1][0].people.__args.filter).toEqual({
      name: { firstName: { ilike: 'Ana\\_\\%%' } },
    });
  });

  it('matches nobody when two people share the name', async () => {
    givePeople([
      { id: 'first', firstName: 'Ada', lastName: 'Lovelace' },
      { id: 'second', firstName: 'Ada', lastName: 'Lovelace' },
    ]);

    await expect(
      findPersonIdByMessengerUserName({ display_name: 'Ada Lovelace' }),
    ).resolves.toBeUndefined();
  });

  it('matches nobody when the person is linked to another Messenger account', async () => {
    givePeople([
      {
        id: 'ada',
        firstName: 'Ada',
        lastName: 'Lovelace',
        secondaryLinkUrl: 'https://www.facebook.com/someone.else',
      },
    ]);

    await expect(
      findPersonIdByMessengerUserName({ display_name: 'Ada Lovelace' }),
    ).resolves.toBeUndefined();
  });

  it('does not search on a single word, a username or a name without letters', async () => {
    await expect(
      findPersonIdByMessengerUserName({ display_name: 'Ada' }),
    ).resolves.toBeUndefined();
    await expect(
      findPersonIdByMessengerUserName({
        display_name: 'ada.lovelace',
        public_identifier: 'ada.lovelace',
      }),
    ).resolves.toBeUndefined();
    await expect(
      findPersonIdByMessengerUserName({ display_name: '123 456' }),
    ).resolves.toBeUndefined();
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
