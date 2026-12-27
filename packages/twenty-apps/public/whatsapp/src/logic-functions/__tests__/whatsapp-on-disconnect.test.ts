import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  enqueueJobs: vi.fn(),
  kvDelete: vi.fn(),
  removeWhatsappConnectionResources: vi.fn(),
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
  'src/logic-functions/utils/remove-whatsapp-connection-resources.util',
  () => ({
    removeWhatsappConnectionResources: mocks.removeWhatsappConnectionResources,
  }),
);

const { whatsappOnDisconnectHandler } =
  await import('src/logic-functions/whatsapp-on-disconnect');

const PAYLOAD = {
  connectionProviderId: 'provider-id',
  connectionProviderName: 'whatsapp',
  connectedAccountId: 'connection-id',
};

describe('whatsappOnDisconnectHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('removes the Unipile account of the connection', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'other-connection-id', externalAccountId: 'acc_2' },
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);

    await whatsappOnDisconnectHandler(PAYLOAD);

    expect(mocks.listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'whatsapp',
    });
    expect(
      mocks.removeWhatsappConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-id',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: false,
    });
  });

  it('removes the Unipile account of a connection whose auth failed', async () => {
    mocks.listConnections.mockResolvedValue([
      {
        id: 'connection-id',
        externalAccountId: 'acc_1',
        authFailedAt: '2026-10-30T09:00:00.000Z',
      },
    ]);

    await whatsappOnDisconnectHandler(PAYLOAD);

    expect(
      mocks.removeWhatsappConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-id',
      unipileAccountId: 'acc_1',
      shouldDeleteMessageChannels: false,
    });
  });

  it('still clears the sync state once the connection is gone', async () => {
    mocks.listConnections.mockResolvedValue([]);

    await whatsappOnDisconnectHandler(PAYLOAD);

    expect(
      mocks.removeWhatsappConnectionResources,
    ).toHaveBeenCalledExactlyOnceWith({
      connectedAccountId: 'connection-id',
      unipileAccountId: null,
      shouldDeleteMessageChannels: false,
    });
  });

  it('fails when the connections cannot be listed', async () => {
    mocks.listConnections.mockRejectedValue(new Error('Network error'));

    await expect(whatsappOnDisconnectHandler(PAYLOAD)).rejects.toThrow(
      'Network error',
    );
    expect(mocks.removeWhatsappConnectionResources).not.toHaveBeenCalled();
  });

  it('forgets when the Unipile account was linked, so only a later sign-in counts as a reconnect', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);
    mocks.removeWhatsappConnectionResources.mockRejectedValue(
      new Error('Unipile account acc_1 removal failed with 429'),
    );

    await expect(whatsappOnDisconnectHandler(PAYLOAD)).rejects.toThrow(
      'removal failed with 429',
    );
    expect(mocks.kvDelete).toHaveBeenCalledExactlyOnceWith(
      'whatsapp-unipile-account-linked-at:acc_1',
    );
  });

  it('retries removing the Unipile account later when the removal fails', async () => {
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);
    mocks.removeWhatsappConnectionResources.mockRejectedValue(
      new Error('Unipile account acc_1 removal failed with 429'),
    );

    await expect(whatsappOnDisconnectHandler(PAYLOAD)).rejects.toThrow(
      'removal failed with 429',
    );
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          {
            jobId: expect.stringMatching(
              /^whatsapp-remove-unipile-account-acc_1-\d+-0$/,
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
