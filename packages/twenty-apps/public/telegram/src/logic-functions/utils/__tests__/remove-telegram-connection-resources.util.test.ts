import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listMessageChannels: vi.fn(),
  deleteMessageChannel: vi.fn(),
  kvDelete: vi.fn(),
  kvGet: vi.fn(),
  deleteUnipileAccountOrThrow: vi.fn(),
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listMessageChannels: mocks.listMessageChannels,
  deleteMessageChannel: mocks.deleteMessageChannel,
  kv: { delete: mocks.kvDelete, get: mocks.kvGet },
}));

vi.mock('src/unipile/utils/delete-unipile-account-or-throw.util', () => ({
  deleteUnipileAccountOrThrow: mocks.deleteUnipileAccountOrThrow,
}));

const { removeTelegramConnectionResources } =
  await import('src/logic-functions/utils/remove-telegram-connection-resources.util');

describe('removeTelegramConnectionResources', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listMessageChannels.mockResolvedValue([{ id: 'channel-id' }]);
    mocks.kvGet.mockResolvedValue(null);
  });

  it('clears the listed conversations of the last import run', async () => {
    mocks.kvGet.mockImplementation(async (key: string) => {
      if (key === 'telegram-history-import:connection-id') {
        return { runId: 'run-1' };
      }

      return key.startsWith('telegram-history-import-planning:')
        ? { chatIds: ['chat-1', 'chat-2'] }
        : null;
    });

    await removeTelegramConnectionResources({
      connectedAccountId: 'connection-id',
      unipileAccountId: null,
      shouldDeleteMessageChannels: false,
    });

    expect(mocks.kvDelete.mock.calls.map(([key]) => key)).toEqual(
      expect.arrayContaining([
        'telegram-history-import-planning:connection-id:run-1',
        'telegram-history-import-chat:connection-id:run-1:chat-1',
        'telegram-history-import-chat:connection-id:run-1:chat-2',
      ]),
    );
  });

  it('keeps the channel and its messages on a plain disconnect, and deletes the sync state, the Unipile account and the routing claim', async () => {
    await removeTelegramConnectionResources({
      connectedAccountId: 'connection-id',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: false,
    });

    expect(mocks.listMessageChannels).not.toHaveBeenCalled();
    expect(mocks.deleteMessageChannel).not.toHaveBeenCalled();
    expect(mocks.deleteUnipileAccountOrThrow).toHaveBeenCalledExactlyOnceWith(
      'acc_1',
    );
    expect(mocks.kvDelete.mock.calls).toEqual([
      ['telegram-settings:connection-id'],
      ['telegram-history-import:connection-id'],
      ['telegram-bot-user:connection-id'],
      ['telegram-unipile-account-linked-at:acc_1'],
      ['unipile-account:acc_1', { scope: 'SERVER' }],
    ]);
  });

  it('deletes the channel, the sync state, the Unipile account and the routing claim', async () => {
    await removeTelegramConnectionResources({
      connectedAccountId: 'connection-id',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: true,
    });

    expect(mocks.deleteMessageChannel).toHaveBeenCalledExactlyOnceWith(
      'channel-id',
    );
    expect(mocks.deleteUnipileAccountOrThrow).toHaveBeenCalledExactlyOnceWith(
      'acc_1',
    );
    expect(mocks.kvDelete.mock.calls).toEqual([
      ['telegram-settings:connection-id'],
      ['telegram-history-import:connection-id'],
      ['telegram-bot-user:connection-id'],
      ['telegram-unipile-account-linked-at:acc_1'],
      ['unipile-account:acc_1', { scope: 'SERVER' }],
    ]);
  });

  it('only deletes the channel and the sync state when the Unipile account is unknown', async () => {
    await removeTelegramConnectionResources({
      connectedAccountId: 'connection-id',
      unipileAccountId: null,
      shouldDeleteMessageChannels: true,
    });

    expect(mocks.deleteMessageChannel).toHaveBeenCalledExactlyOnceWith(
      'channel-id',
    );
    expect(mocks.deleteUnipileAccountOrThrow).not.toHaveBeenCalled();
    expect(mocks.kvDelete).toHaveBeenCalledTimes(3);
    expect(mocks.kvDelete).not.toHaveBeenCalledWith(
      'unipile-account:acc_1',
      expect.anything(),
    );
  });
});
