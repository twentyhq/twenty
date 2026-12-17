import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  removeInstagramConnectionResources: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineUninstallLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
}));

vi.mock(
  'src/logic-functions/utils/remove-instagram-connection-resources.util',
  () => ({
    removeInstagramConnectionResources:
      mocks.removeInstagramConnectionResources,
  }),
);

const { instagramUninstallHandler } =
  await import('src/logic-functions/instagram-uninstall');

describe('instagramUninstallHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('removes the resources of every Instagram connection', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-1', externalAccountId: 'acc_1' },
      { id: 'connection-2', externalAccountId: 'acc_2' },
    ]);

    await expect(instagramUninstallHandler()).resolves.toEqual({
      removedConnectionCount: 2,
    });
    expect(mocks.listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'instagram',
    });
    expect(mocks.removeInstagramConnectionResources).toHaveBeenCalledWith({
      connectedAccountId: 'connection-1',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: true,
    });
    expect(mocks.removeInstagramConnectionResources).toHaveBeenCalledWith({
      connectedAccountId: 'connection-2',
      unipileAccountId: 'acc_2',
      shouldDeleteMessageChannels: true,
    });
    expect(mocks.removeInstagramConnectionResources).toHaveBeenCalledTimes(2);
  });

  it('cleans up the other connections, then fails so the uninstall is retried', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-1', externalAccountId: 'acc_1' },
      { id: 'connection-2', externalAccountId: 'acc_2' },
    ]);
    mocks.removeInstagramConnectionResources.mockRejectedValueOnce(
      new Error('Unipile is down'),
    );

    await expect(instagramUninstallHandler()).rejects.toThrow(
      'Instagram cleanup failed for connections connection-1',
    );
    expect(mocks.removeInstagramConnectionResources).toHaveBeenCalledTimes(2);
  });
});
