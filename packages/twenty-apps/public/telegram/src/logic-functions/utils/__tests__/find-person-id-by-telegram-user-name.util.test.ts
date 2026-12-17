import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
  },
}));

const { findPersonIdByTelegramUserName } =
  await import('src/logic-functions/utils/find-person-id-by-telegram-user-name.util');

const givePeople = (
  people: {
    id: string;
    firstName: string;
    lastName: string;
    telegramHandle?: string;
  }[],
) =>
  mocks.query.mockResolvedValue({
    people: {
      edges: people.map(({ id, firstName, lastName, telegramHandle }) => ({
        node: { id, name: { firstName, lastName }, telegramHandle },
      })),
    },
  });

describe('findPersonIdByTelegramUserName', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('matches the only person with the same full name, ignoring case and accents', async () => {
    givePeople([
      { id: 'thomas', firstName: 'Thomas', lastName: 'Des Francs' },
      { id: 'other', firstName: 'Thomas', lastName: 'Dupont' },
    ]);

    await expect(
      findPersonIdByTelegramUserName({ display_name: 'thomas des  francs' }),
    ).resolves.toBe('thomas');
    expect(mocks.query.mock.calls[0][0].people.__args.filter).toEqual({
      name: { firstName: { ilike: 'thomas%' } },
    });
  });

  it('prefers the address-book name and matches accented names', async () => {
    givePeople([{ id: 'daphne', firstName: 'Daphné', lastName: 'Müller' }]);

    await expect(
      findPersonIdByTelegramUserName({
        display_name: 'D.',
        specifics: { contact_name: 'Daphne Muller' },
      }),
    ).resolves.toBe('daphne');
  });

  it('matches nobody when two people share the name', async () => {
    givePeople([
      { id: 'first', firstName: 'Ada', lastName: 'Lovelace' },
      { id: 'second', firstName: 'Ada', lastName: 'Lovelace' },
    ]);

    await expect(
      findPersonIdByTelegramUserName({ display_name: 'Ada Lovelace' }),
    ).resolves.toBeUndefined();
  });

  it('matches nobody when the person is linked to another Telegram account', async () => {
    givePeople([
      {
        id: 'ada',
        firstName: 'Ada',
        lastName: 'Lovelace',
        telegramHandle: 'someone_else',
      },
    ]);

    await expect(
      findPersonIdByTelegramUserName({ display_name: 'Ada Lovelace' }),
    ).resolves.toBeUndefined();
  });

  it('matches nobody when more people share the first name than one page holds', async () => {
    mocks.query.mockResolvedValue({
      people: {
        totalCount: 201,
        edges: [
          {
            node: {
              id: 'ada',
              name: { firstName: 'Ada', lastName: 'Lovelace' },
            },
          },
        ],
      },
    });

    await expect(
      findPersonIdByTelegramUserName({ display_name: 'Ada Lovelace' }),
    ).resolves.toBeUndefined();
  });

  it('does not search on a single word or a name without letters', async () => {
    await expect(
      findPersonIdByTelegramUserName({ display_name: 'Ada' }),
    ).resolves.toBeUndefined();
    await expect(
      findPersonIdByTelegramUserName({ display_name: '+33 6 12' }),
    ).resolves.toBeUndefined();
    expect(mocks.query).not.toHaveBeenCalled();
  });
});
