import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  enqueueSnackbar: vi.fn(),
  fetchMessengerChatOptions: vi.fn(),
}));

vi.mock('twenty-sdk/front-component', () => ({
  enqueueSnackbar: mocks.enqueueSnackbar,
  t: (message: string) => message,
}));

vi.mock('src/front-components/utils/fetch-messenger-chat-options.util', () => ({
  fetchMessengerChatOptions: mocks.fetchMessengerChatOptions,
}));

const { loadMoreMessengerChatOptions } =
  await import('src/front-components/utils/load-more-messenger-chat-options.util');

describe('loadMoreMessengerChatOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the longer list', async () => {
    const page = { chats: [], hasMore: false };

    mocks.fetchMessengerChatOptions.mockResolvedValue(page);

    await expect(
      loadMoreMessengerChatOptions({
        connectedAccountId: 'connected-account-id',
        limit: 100,
      }),
    ).resolves.toBe(page);
    expect(mocks.fetchMessengerChatOptions).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      limit: 100,
    });
    expect(mocks.enqueueSnackbar).not.toHaveBeenCalled();
  });

  it('reports a failed request and returns no list, so the loaded one stays', async () => {
    mocks.fetchMessengerChatOptions.mockRejectedValue(new Error('boom'));

    await expect(
      loadMoreMessengerChatOptions({
        connectedAccountId: 'connected-account-id',
        limit: 100,
      }),
    ).resolves.toBeUndefined();
    expect(mocks.enqueueSnackbar).toHaveBeenCalledExactlyOnceWith({
      message: 'Could not load more Messenger conversations.',
      variant: 'error',
    });
  });
});
