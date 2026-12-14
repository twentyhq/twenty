import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  kvGet: vi.fn(),
  kvSet: vi.fn(),
  getUnipileUser: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  kv: { get: mocks.kvGet, set: mocks.kvSet },
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

vi.mock(
  'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util',
  () => ({
    consumeLinkedinProfileLookupOrThrow:
      mocks.consumeLinkedinProfileLookupOrThrow,
  }),
);

const { withLinkedinChatCounterpart } =
  await import('src/logic-functions/utils/with-linkedin-chat-counterpart.util');

const NEW_CONNECTION_CHAT = {
  id: 'CLASSIC_2-MDA3ZjA5',
  name: '',
  is_group: false,
  is_1to1: true,
  user_id: 'ACoDAPHNE',
};

const resolve = (chat: typeof NEW_CONNECTION_CHAT) =>
  withLinkedinChatCounterpart({ chat, unipileAccountId: 'acc_1' });

describe('withLinkedinChatCounterpart', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mocks.kvGet.mockResolvedValue(null);
    mocks.consumeLinkedinProfileLookupOrThrow.mockResolvedValue(undefined);
  });

  it('names a new connection conversation after the profile of its counterpart', async () => {
    mocks.getUnipileUser.mockResolvedValue({
      id: 'ACoDAPHNE',
      display_name: '',
      first_name: 'Daphné',
      last_name: 'Müller',
    });

    await expect(resolve(NEW_CONNECTION_CHAT)).resolves.toMatchObject({
      user: { id: 'ACoDAPHNE', display_name: 'Daphné Müller' },
    });
    expect(mocks.kvSet).toHaveBeenCalledWith(
      'linkedin-display-name:ACoDAPHNE',
      'Daphné Müller',
    );
  });

  it('reuses a cached name without spending a profile lookup', async () => {
    mocks.kvGet.mockResolvedValue('Daphné Müller');

    await expect(resolve(NEW_CONNECTION_CHAT)).resolves.toMatchObject({
      user: { display_name: 'Daphné Müller' },
    });
    expect(mocks.consumeLinkedinProfileLookupOrThrow).not.toHaveBeenCalled();
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
  });

  it('keeps a conversation that already names its counterpart', async () => {
    const chat = {
      ...NEW_CONNECTION_CHAT,
      user: { id: 'ACoDAPHNE', display_name: 'Daphné Müller' },
    };

    await expect(resolve(chat)).resolves.toBe(chat);
    expect(mocks.kvGet).not.toHaveBeenCalled();
  });

  it('keeps the conversation as is when the lookup fails', async () => {
    mocks.consumeLinkedinProfileLookupOrThrow.mockRejectedValue(
      new Error('no lookup left today'),
    );

    await expect(resolve(NEW_CONNECTION_CHAT)).resolves.toBe(
      NEW_CONNECTION_CHAT,
    );
  });
});
