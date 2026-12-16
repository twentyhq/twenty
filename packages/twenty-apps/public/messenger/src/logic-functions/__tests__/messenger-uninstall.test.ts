import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  removeMessengerConnectionResources: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineUninstallLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
}));

vi.mock(
  'src/logic-functions/utils/remove-messenger-connection-resources.util',
  () => ({
    removeMessengerConnectionResources:
      mocks.removeMessengerConnectionResources,
  }),
);

const { messengerUninstallHandler } =
  await import('src/logic-functions/messenger-uninstall');

describe('messengerUninstallHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('removes the resources of every Messenger connection, message channels included', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-1', externalAccountId: 'acc_1' },
      { id: 'connection-2', externalAccountId: 'acc_2' },
    ]);

    await expect(messengerUninstallHandler()).resolves.toEqual({
      removedConnectionCount: 2,
    });
    expect(mocks.listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'messenger',
    });
    expect(mocks.removeMessengerConnectionResources).toHaveBeenCalledWith({
      connectedAccountId: 'connection-1',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: true,
    });
    expect(mocks.removeMessengerConnectionResources).toHaveBeenCalledWith({
      connectedAccountId: 'connection-2',
      unipileAccountId: 'acc_2',
      shouldDeleteMessageChannels: true,
    });
    expect(mocks.removeMessengerConnectionResources).toHaveBeenCalledTimes(2);
  });

  it('cleans up the other connections, then fails so the uninstall is retried', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-1', externalAccountId: 'acc_1' },
      { id: 'connection-2', externalAccountId: 'acc_2' },
    ]);
    mocks.removeMessengerConnectionResources.mockRejectedValueOnce(
      new Error('Unipile is down'),
    );

    await expect(messengerUninstallHandler()).rejects.toThrow(
      'Messenger cleanup failed for connections connection-1',
    );
    expect(mocks.removeMessengerConnectionResources).toHaveBeenCalledTimes(2);
  });
});
