import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  enqueueJobs: vi.fn(),
  kvDelete: vi.fn(),
  removeTelegramConnectionResources: vi.fn(),
  unlinkTelegramBotUser: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
  enqueueJobs: mocks.enqueueJobs,
  kv: { delete: mocks.kvDelete },
}));

vi.mock(
  'src/logic-functions/utils/remove-telegram-connection-resources.util',
  () => ({
    removeTelegramConnectionResources: mocks.removeTelegramConnectionResources,
  }),
);

vi.mock('src/logic-functions/utils/unlink-telegram-bot-user.util', () => ({
  unlinkTelegramBotUser: mocks.unlinkTelegramBotUser,
}));

const { telegramOnDisconnectHandler } =
  await import('src/logic-functions/telegram-on-disconnect');

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'telegram',
  connectedAccountId: 'connection-id',
};

describe('telegramOnDisconnectHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('removes the Unipile account of the connection', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'other-connection-id', externalAccountId: 'acc_2' },
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);

    await telegramOnDisconnectHandler(PAYLOAD);

    expect(mocks.listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'telegram',
    });
    expect(
      mocks.removeTelegramConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-id',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: false,
    });
    expect(mocks.unlinkTelegramBotUser).toHaveBeenCalledExactlyOnceWith({
      connection: { id: 'connection-id', externalAccountId: 'acc_1' },
      otherConnections: [
        { id: 'other-connection-id', externalAccountId: 'acc_2' },
      ],
    });
  });

  it('leaves Unipile alone for a connection made with Log in with Telegram', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: '42' },
    ]);

    await telegramOnDisconnectHandler(PAYLOAD);

    expect(
      mocks.removeTelegramConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-id',
      unipileAccountId: null,
      shouldDeleteMessageChannels: false,
    });
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });

  it('removes the Unipile account of a connection whose auth failed', async () => {
    mocks.listConnections.mockResolvedValue([
      {
        id: 'connection-id',
        externalAccountId: 'acc_1',
        authFailedAt: '2026-10-30T09:00:00.000Z',
      },
    ]);

    await telegramOnDisconnectHandler(PAYLOAD);

    expect(
      mocks.removeTelegramConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-id',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: false,
    });
  });

  it('still clears the sync state once the connection is gone', async () => {
    mocks.listConnections.mockResolvedValue([]);

    await telegramOnDisconnectHandler(PAYLOAD);

    expect(
      mocks.removeTelegramConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-id',
      unipileAccountId: null,
      shouldDeleteMessageChannels: false,
    });
  });

  it('fails when the connections cannot be listed', async () => {
    mocks.listConnections.mockRejectedValue(new Error('Network error'));

    await expect(telegramOnDisconnectHandler(PAYLOAD)).rejects.toThrow(
      'Network error',
    );
    expect(mocks.removeTelegramConnectionResources).not.toHaveBeenCalled();
  });

  it('forgets when the Unipile account was linked, so only a later sign-in counts as a reconnect', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);
    mocks.removeTelegramConnectionResources.mockRejectedValue(
      new Error('Unipile account acc_1 removal failed with 429'),
    );

    await expect(telegramOnDisconnectHandler(PAYLOAD)).rejects.toThrow(
      'removal failed with 429',
    );
    expect(mocks.kvDelete).toHaveBeenCalledExactlyOnceWith(
      'telegram-unipile-account-linked-at:acc_1',
    );
  });

  it('retries removing the Unipile account later when the removal fails', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);
    mocks.removeTelegramConnectionResources.mockRejectedValue(
      new Error('Unipile account acc_1 removal failed with 429'),
    );

    await expect(telegramOnDisconnectHandler(PAYLOAD)).rejects.toThrow(
      'removal failed with 429',
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          {
            jobId: expect.stringMatching(
              /^telegram-remove-unipile-account-acc_1-\d+-0$/,
            ),
            payload: {
              unipileAccountId: 'acc_1',
              connectedAccountId: 'connection-id',
              disconnectedAt: expect.any(String),
              attempt: 0,
            },
          },
        ],
        delayMs: 60 * 1000,
      }),
    );
  });
});
