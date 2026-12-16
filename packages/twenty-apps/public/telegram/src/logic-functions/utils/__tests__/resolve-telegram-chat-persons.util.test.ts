import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findPersonIdsByTelegramHandle: vi.fn(),
  findPersonIdByTelegramUserName: vi.fn(),
  setPersonTelegramHandle: vi.fn(),
  createTelegramPerson: vi.fn(),
}));

vi.mock(
  'src/logic-functions/utils/find-person-ids-by-telegram-handle.util',
  () => ({
    findPersonIdsByTelegramHandle: mocks.findPersonIdsByTelegramHandle,
  }),
);
vi.mock(
  'src/logic-functions/utils/find-person-id-by-telegram-user-name.util',
  () => ({
    findPersonIdByTelegramUserName: mocks.findPersonIdByTelegramUserName,
  }),
);
vi.mock('src/logic-functions/utils/set-person-telegram-handle.util', () => ({
  setPersonTelegramHandle: mocks.setPersonTelegramHandle,
}));
vi.mock('src/logic-functions/utils/create-telegram-person.util', () => ({
  createTelegramPerson: mocks.createTelegramPerson,
}));

const { resolveTelegramChatPersons } =
  await import('src/logic-functions/utils/resolve-telegram-chat-persons.util');

const SETTINGS = {
  importPolicy: 'ALL',
  contactAutoCreationPolicy: 'NONE',
} as Parameters<typeof resolveTelegramChatPersons>[0]['settings'];

const ADA = {
  user: { id: '42', display_name: 'Ada Lovelace' },
  handle: 'ada',
} as Parameters<typeof resolveTelegramChatPersons>[0]['counterparts'][number];

const resolve = (isGroupChat: boolean) =>
  resolveTelegramChatPersons({
    settings: SETTINGS,
    counterparts: [ADA],
    hasUserSentMessage: async () => false,
    isGroupChat,
  });

describe('resolveTelegramChatPersons', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    mocks.findPersonIdsByTelegramHandle.mockResolvedValue([]);
    mocks.findPersonIdByTelegramUserName.mockResolvedValue('person-by-name');
  });

  it('moves a person stored under the user id to the new username', async () => {
    mocks.findPersonIdsByTelegramHandle.mockImplementation(
      async (handle: string) => (handle === '42' ? ['person-by-id'] : []),
    );

    const persons = await resolve(false);

    expect(persons?.personIdByHandle.get('ada')).toBe('person-by-id');
    expect(mocks.setPersonTelegramHandle).toHaveBeenCalledWith({
      personId: 'person-by-id',
      handle: 'ada',
    });
    expect(mocks.findPersonIdByTelegramUserName).not.toHaveBeenCalled();
  });

  it('matches by name in a 1:1 chat', async () => {
    const persons = await resolve(false);

    expect(persons?.personIdByHandle.get('ada')).toBe('person-by-name');
  });

  it('never matches a group member by name', async () => {
    const persons = await resolve(true);

    expect(mocks.findPersonIdByTelegramUserName).not.toHaveBeenCalled();
    expect(persons?.personIdByHandle.size ?? 0).toBe(0);
  });
});
