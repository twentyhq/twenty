import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  enqueueSnackbar: vi.fn(),
  fetchInstagramChatOptions: vi.fn(),
}));

vi.mock('twenty-sdk/front-component', () => ({
  enqueueSnackbar: mocks.enqueueSnackbar,
  t: (message: string) => message,
}));

vi.mock('src/front-components/utils/fetch-instagram-chat-options.util', () => ({
  fetchInstagramChatOptions: mocks.fetchInstagramChatOptions,
}));

const { loadMoreInstagramChatOptions } =
  await import('src/front-components/utils/load-more-instagram-chat-options.util');

describe('loadMoreInstagramChatOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the longer list', async () => {
    const page = { chats: [], hasMore: false };

    mocks.fetchInstagramChatOptions.mockResolvedValue(page);

    await expect(
      loadMoreInstagramChatOptions({
        connectedAccountId: 'connected-account-id',
        limit: 100,
      }),
    ).resolves.toBe(page);
    expect(mocks.fetchInstagramChatOptions).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connected-account-id',
      limit: 100,
    });
    expect(mocks.enqueueSnackbar).not.toHaveBeenCalled();
  });

  it('reports a failed request and returns no list, so the loaded one stays', async () => {
    mocks.fetchInstagramChatOptions.mockRejectedValue(new Error('boom'));

    await expect(
      loadMoreInstagramChatOptions({
        connectedAccountId: 'connected-account-id',
        limit: 100,
      }),
    ).resolves.toBeUndefined();
    expect(mocks.enqueueSnackbar).toHaveBeenCalledExactlyOnceWith({
      message: 'Could not load more Instagram conversations.',
      variant: 'error',
    });
  });
});
