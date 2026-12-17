import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ query: vi.fn(), mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    query = mocks.query;
    mutation = mocks.mutation;
  },
}));

const { normalizePersonTelegramHandles } =
  await import('src/logic-functions/utils/normalize-person-telegram-handles.util');

type TelegramPerson = { id: string; telegramHandle: string | null };

const buildEvent = ({ id, telegramHandle }: TelegramPerson) => ({
  properties: { after: { id, telegramHandle } },
});

const mockStoredPeople = (people: TelegramPerson[]) =>
  mocks.query.mockResolvedValueOnce({
    people: { edges: people.map((node) => ({ node })) },
  });

describe('normalizePersonTelegramHandles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.mutation.mockImplementation(
      async ({
        updatePeople: {
          __args: { filter },
        },
      }) => ({ updatePeople: [{ id: filter.and[0].id.eq }] }),
    );
  });

  it('rewrites an @username or a t.me link as the bare lowercase username', async () => {
    const people = [
      { id: 'person-1', telegramHandle: '@Ada_Lovelace' },
      { id: 'person-2', telegramHandle: 'https://t.me/grace_hopper/' },
    ];

    mockStoredPeople(people);

    await expect(
      normalizePersonTelegramHandles({ events: people.map(buildEvent) }),
    ).resolves.toEqual({ normalizedPersonCount: 2 });

    expect(mocks.mutation).toHaveBeenCalledWith({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: 'person-1' } },
              { telegramHandle: { eq: '@Ada_Lovelace' } },
            ],
          },
          data: { telegramHandle: 'ada_lovelace' },
        },
        id: true,
      },
    });
    expect(mocks.mutation).toHaveBeenCalledWith({
      updatePeople: {
        __args: {
          filter: {
            and: [
              { id: { eq: 'person-2' } },
              { telegramHandle: { eq: 'https://t.me/grace_hopper/' } },
            ],
          },
          data: { telegramHandle: 'grace_hopper' },
        },
        id: true,
      },
    });
  });

  it('leaves handles already stored as messages are, and values that are no handle', async () => {
    await expect(
      normalizePersonTelegramHandles({
        events: [
          buildEvent({ id: 'person-1', telegramHandle: 'ada_lovelace' }),
          buildEvent({ id: 'person-2', telegramHandle: '123456789' }),
          buildEvent({ id: 'person-3', telegramHandle: 'not a handle' }),
          buildEvent({ id: 'person-4', telegramHandle: null }),
        ],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.query).not.toHaveBeenCalled();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('keeps a handle edited after a delayed event', async () => {
    mockStoredPeople([{ id: 'person-1', telegramHandle: 'grace_hopper' }]);

    await expect(
      normalizePersonTelegramHandles({
        events: [
          buildEvent({ id: 'person-1', telegramHandle: '@Ada_Lovelace' }),
        ],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.query).toHaveBeenCalledOnce();
    expect(mocks.mutation).not.toHaveBeenCalled();
  });

  it('does not count a person whose handle changed before the update', async () => {
    mockStoredPeople([{ id: 'person-1', telegramHandle: '@Ada_Lovelace' }]);
    mocks.mutation.mockResolvedValueOnce({ updatePeople: [] });

    await expect(
      normalizePersonTelegramHandles({
        events: [
          buildEvent({ id: 'person-1', telegramHandle: '@Ada_Lovelace' }),
        ],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });
  });
});
