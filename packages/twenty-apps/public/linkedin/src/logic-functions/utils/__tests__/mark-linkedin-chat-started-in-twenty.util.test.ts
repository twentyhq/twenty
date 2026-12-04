import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ kvSet: vi.fn() }));

vi.mock('twenty-sdk/logic-function', () => ({ kv: { set: mocks.kvSet } }));

const { markLinkedinChatStartedInTwenty } =
  await import('src/logic-functions/utils/mark-linkedin-chat-started-in-twenty.util');

describe('markLinkedinChatStartedInTwenty', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('stores the chat under its own key', async () => {
    await markLinkedinChatStartedInTwenty({
      connectedAccountId: 'connected-account-id',
      chatId: 'chat-1',
    });

    expect(mocks.kvSet).toHaveBeenCalledExactlyOnceWith(
      'linkedin-started-chat:connected-account-id:chat-1',
      true,
    );
  });

  it('does not fail the already sent message when the chat cannot be stored', async () => {
    mocks.kvSet.mockRejectedValue(new Error('kv unavailable'));

    await expect(
      markLinkedinChatStartedInTwenty({
        connectedAccountId: 'connected-account-id',
        chatId: 'chat-1',
      }),
    ).resolves.toBeUndefined();
  });
});
