import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  enqueueSnackbar: vi.fn(),
  fetchTelegramChatOptions: vi.fn(),
}));

vi.mock('twenty-sdk/front-component', () => ({
  enqueueSnackbar: mocks.enqueueSnackbar,
  t: (message: string) => message,
}));

vi.mock('src/front-components/utils/fetch-telegram-chat-options.util', () => ({
  fetchTelegramChatOptions: mocks.fetchTelegramChatOptions,
}));

const { loadMoreTelegramChatOptions } =
  await import('src/front-components/utils/load-more-telegram-chat-options.util');

describe('loadMoreTelegramChatOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the longer list', async () => {
    const page = { chats: [], hasMore: false };

    mocks.fetchTelegramChatOptions.mockResolvedValue(page);

    await expect(
      loadMoreTelegramChatOptions({
        connectedAccountId: 'connected-account-id',
        limit: 100,
      }),
    ).resolves.toBe(page);
    expect(mocks.fetchTelegramChatOptions).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      limit: 100,
    });
    expect(mocks.enqueueSnackbar).not.toHaveBeenCalled();
  });

  it('reports a failed request and returns no list, so the loaded one stays', async () => {
    mocks.fetchTelegramChatOptions.mockRejectedValue(new Error('boom'));

    await expect(
      loadMoreTelegramChatOptions({
        connectedAccountId: 'connected-account-id',
        limit: 100,
      }),
    ).resolves.toBeUndefined();
    expect(mocks.enqueueSnackbar).toHaveBeenCalledExactlyOnceWith({
      message: 'Could not load more Telegram conversations.',
      variant: 'error',
    });
  });
});
