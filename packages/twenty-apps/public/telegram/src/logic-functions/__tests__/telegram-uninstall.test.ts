import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  removeTelegramConnectionResources: vi.fn(),
  findTelegramUserLinks: vi.fn(),
  releaseTelegramUserClaim: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineUninstallLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
}));

vi.mock(
  'src/logic-functions/utils/remove-telegram-connection-resources.util',
  () => ({
    removeTelegramConnectionResources: mocks.removeTelegramConnectionResources,
  }),
);

vi.mock('twenty-client-sdk/core', () => ({
  CoreApiClient: vi.fn(),
}));

vi.mock('src/logic-functions/data/find-telegram-user-links', () => ({
  findTelegramUserLinks: mocks.findTelegramUserLinks,
}));

vi.mock('src/logic-functions/utils/release-telegram-user-claim', () => ({
  releaseTelegramUserClaim: mocks.releaseTelegramUserClaim,
}));

const { telegramUninstallHandler } =
  await import('src/logic-functions/telegram-uninstall');

describe('telegramUninstallHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mocks.findTelegramUserLinks.mockResolvedValue([]);
  });

  it('frees the Telegram accounts linked to the bot so another workspace can connect them', async () => {
    mocks.listConnections.mockResolvedValue([]);
    mocks.findTelegramUserLinks.mockResolvedValue([
      { id: 'link-1', telegramUserId: '42' },
      { id: 'link-2' },
    ]);

    await expect(telegramUninstallHandler()).resolves.toEqual({
      removedConnectionCount: 0,
      releasedClaimCount: 1,
    });
    expect(mocks.releaseTelegramUserClaim).toHaveBeenCalledExactlyOnceWith(
      '42',
    );
  });

  it('leaves Unipile alone for a connection made with Log in with Telegram', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-1', externalAccountId: '42' },
    ]);

    await telegramUninstallHandler();

    expect(
      mocks.removeTelegramConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-1',
      unipileAccountId: null,
      shouldDeleteMessageChannels: true,
    });
  });

  it('removes the resources of every Telegram connection', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-1', externalAccountId: 'acc_1' },
      { id: 'connection-2', externalAccountId: 'acc_2' },
    ]);

    await expect(telegramUninstallHandler()).resolves.toEqual({
      removedConnectionCount: 2,
      releasedClaimCount: 0,
    });
    expect(mocks.listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'telegram',
    });
    expect(mocks.removeTelegramConnectionResources).toHaveBeenCalledWith({
      connectedAccountId: 'connection-1',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: true,
    });
    expect(mocks.removeTelegramConnectionResources).toHaveBeenCalledWith({
      connectedAccountId: 'connection-2',
      unipileAccountId: 'acc_2',
      shouldDeleteMessageChannels: true,
    });
    expect(mocks.removeTelegramConnectionResources).toHaveBeenCalledTimes(2);
  });

  it('cleans up the other connections, then fails so the uninstall is retried', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-1', externalAccountId: 'acc_1' },
      { id: 'connection-2', externalAccountId: 'acc_2' },
    ]);
    mocks.removeTelegramConnectionResources.mockRejectedValueOnce(
      new Error('Unipile is down'),
    );

    await expect(telegramUninstallHandler()).rejects.toThrow(
      'Telegram cleanup failed for connections connection-1',
    );
    expect(mocks.removeTelegramConnectionResources).toHaveBeenCalledTimes(2);
  });
});
