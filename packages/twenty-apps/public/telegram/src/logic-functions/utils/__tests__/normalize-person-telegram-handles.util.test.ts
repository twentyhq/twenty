import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ mutation: vi.fn() }));

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: class {
    mutation = mocks.mutation;
  },
}));

const { normalizePersonTelegramHandles } =
  await import('src/logic-functions/utils/normalize-person-telegram-handles.util');

const buildEvent = (id: string, telegramHandle: string | null) => ({
  properties: { after: { id, telegramHandle } },
});

describe('normalizePersonTelegramHandles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rewrites an @username or a t.me link as the bare lowercase username', async () => {
    await expect(
      normalizePersonTelegramHandles({
        events: [
          buildEvent('person-1', '@Ada_Lovelace'),
          buildEvent('person-2', 'https://t.me/grace_hopper/'),
        ],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 2 });

    expect(mocks.mutation).toHaveBeenCalledWith({
      updatePerson: {
        __args: { id: 'person-1', data: { telegramHandle: 'ada_lovelace' } },
        id: true,
      },
    });
    expect(mocks.mutation).toHaveBeenCalledWith({
      updatePerson: {
        __args: { id: 'person-2', data: { telegramHandle: 'grace_hopper' } },
        id: true,
      },
    });
  });

  it('leaves handles already stored as messages are, and values that are no handle', async () => {
    await expect(
      normalizePersonTelegramHandles({
        events: [
          buildEvent('person-1', 'ada_lovelace'),
          buildEvent('person-2', '123456789'),
          buildEvent('person-3', 'not a handle'),
          buildEvent('person-4', null),
        ],
      }),
    ).resolves.toEqual({ normalizedPersonCount: 0 });

    expect(mocks.mutation).not.toHaveBeenCalled();
  });
});
