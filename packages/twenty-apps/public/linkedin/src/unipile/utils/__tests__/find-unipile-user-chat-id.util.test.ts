import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ getUserChat: vi.fn() }));

vi.mock('@unipile/sdk', () => ({
  UnipileMessaging: class {
    getUserChat = mocks.getUserChat;
  },
}));

vi.mock('src/unipile/utils/get-unipile-request-options.util', () => ({
  getUnipileRequestOptions: () => ({ auth: 'key', throwOnError: true }),
}));

const { findUnipileUserChatId } =
  await import('src/unipile/utils/find-unipile-user-chat-id.util');

const find = () => findUnipileUserChatId({ accountId: 'acc_1', userId: 'u_1' });

describe('findUnipileUserChatId', () => {
  beforeEach(() => {
    mocks.getUserChat.mockReset();
  });

  it('returns the chat the account already has with the user', async () => {
    mocks.getUserChat.mockResolvedValue({
      data: { data: [{ chat_id: 'chat-1' }] },
    });

    await expect(find()).resolves.toBe('chat-1');
  });

  it('returns null when Unipile has no chat with the user yet', async () => {
    mocks.getUserChat.mockRejectedValue({
      status: 404,
      title: 'Resource not found',
    });

    await expect(find()).resolves.toBeNull();
  });

  it('still fails on other Unipile errors', async () => {
    mocks.getUserChat.mockRejectedValue({ status: 500, title: 'Boom' });

    await expect(find()).rejects.toThrow('Unipile get user chat failed (500)');
  });
});
