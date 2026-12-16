import { beforeEach, describe, expect, it, vi } from 'vitest';

import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

const mocks = vi.hoisted(() => ({
  listUnipileChatParticipants: vi.fn(),
  getUnipileUser: vi.fn(),
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

vi.mock('src/unipile/utils/list-unipile-chat-participants.util', () => ({
  listUnipileChatParticipants: mocks.listUnipileChatParticipants,
}));

const { withTelegramChatParticipants } =
  await import('src/logic-functions/utils/with-telegram-chat-participants.util');

const MEMBER = {
  is_self: false,
  user: { id: '33622222222@s.telegram.net', display_name: 'Priya Nair' },
};

const GROUP_CHAT = {
  id: 'chat-1',
  name: 'Q4 hiring',
  is_group: true,
  is_1to1: false,
};

describe('withTelegramChatParticipants', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listUnipileChatParticipants.mockResolvedValue([MEMBER]);
  });

  it('reads the members of a group Unipile returned without them', async () => {
    await expect(
      withTelegramChatParticipants({
        unipileAccountId: 'acc_1',
        chat: GROUP_CHAT,
        deadlineAtMs: 1000,
      }),
    ).resolves.toEqual({ ...GROUP_CHAT, participants: [MEMBER] });
    expect(mocks.listUnipileChatParticipants).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      chatId: 'chat-1',
      deadlineAtMs: 1000,
    });
  });

  it('keeps the members Unipile returned with the group', async () => {
    const chat = { ...GROUP_CHAT, participants: [MEMBER] };

    await expect(
      withTelegramChatParticipants({ unipileAccountId: 'acc_1', chat }),
    ).resolves.toBe(chat);
    expect(mocks.listUnipileChatParticipants).not.toHaveBeenCalled();
  });

  const ONE_TO_ONE_CHAT = {
    id: 'chat-2',
    name: 'Jane Doe',
    is_group: false,
    is_1to1: true,
    user_id: '780386020',
  };

  it('reads the user of a one-to-one chat Unipile returned with its id only', async () => {
    const user = {
      id: '780386020',
      display_name: 'Jane Doe',
      public_identifier: 'jane_doe',
    };

    mocks.getUnipileUser.mockResolvedValue(user);

    await expect(
      withTelegramChatParticipants({
        unipileAccountId: 'acc_1',
        chat: ONE_TO_ONE_CHAT,
        deadlineAtMs: 1000,
      }),
    ).resolves.toEqual({ ...ONE_TO_ONE_CHAT, user });
    expect(mocks.getUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_1',
      userId: '780386020',
      deadlineAtMs: 1000,
    });
  });

  it('falls back to the user id when the user cannot be read', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.getUnipileUser.mockRejectedValue(new Error('not found'));

    await expect(
      withTelegramChatParticipants({
        unipileAccountId: 'acc_1',
        chat: ONE_TO_ONE_CHAT,
      }),
    ).resolves.toEqual({
      ...ONE_TO_ONE_CHAT,
      user: { id: '780386020', display_name: 'Jane Doe' },
    });
  });

  it('lets a rate limit through', async () => {
    mocks.getUnipileUser.mockRejectedValue(
      new UnipileRateLimitError('rate limited', 60),
    );

    await expect(
      withTelegramChatParticipants({
        unipileAccountId: 'acc_1',
        chat: ONE_TO_ONE_CHAT,
      }),
    ).rejects.toBeInstanceOf(UnipileRateLimitError);
  });

  it('asks nothing for a one-to-one chat that has its user', async () => {
    const chat = {
      ...ONE_TO_ONE_CHAT,
      user: { id: '780386020', display_name: 'Jane Doe' },
    };

    await expect(
      withTelegramChatParticipants({ unipileAccountId: 'acc_1', chat }),
    ).resolves.toBe(chat);
    expect(mocks.getUnipileUser).not.toHaveBeenCalled();
    expect(mocks.listUnipileChatParticipants).not.toHaveBeenCalled();
  });
});
