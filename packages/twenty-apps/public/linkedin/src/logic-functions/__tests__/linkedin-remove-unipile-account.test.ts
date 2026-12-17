import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  listMessageChannels: vi.fn(),
  enqueueJobs: vi.fn(),
  kvGet: vi.fn(),
  kvDelete: vi.fn(),
  deleteUnipileAccountOrThrow: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
  listMessageChannels: mocks.listMessageChannels,
  enqueueJobs: mocks.enqueueJobs,
  kv: { get: mocks.kvGet, delete: mocks.kvDelete },
}));

vi.mock('src/unipile/utils/delete-unipile-account-or-throw.util', () => ({
  deleteUnipileAccountOrThrow: mocks.deleteUnipileAccountOrThrow,
}));

const { linkedinRemoveUnipileAccountHandler } =
  await import('src/logic-functions/linkedin-remove-unipile-account');

const mockLinkedAt = (linkedAt: string) =>
  mocks.kvGet.mockImplementation(async (key: string) =>
    key === 'linkedin-unipile-account-linked-at:acc_1' ? linkedAt : null,
  );

describe('linkedinRemoveUnipileAccountHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.kvGet.mockResolvedValue(null);
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1', authFailedAt: null },
    ]);
    mocks.listMessageChannels.mockResolvedValue([
      { connectedAccountId: 'connection-id', isSyncEnabled: true },
    ]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('deletes an account no connection uses and its routing claim', async () => {
    await expect(
      linkedinRemoveUnipileAccountHandler({ unipileAccountId: 'acc_0' }),
    ).resolves.toEqual({ removed: true });
    expect(mocks.deleteUnipileAccountOrThrow).toHaveBeenCalledExactlyOnceWith(
      'acc_0',
    );
    expect(mocks.kvDelete).toHaveBeenCalledWith('unipile-account:acc_0', {
      scope: 'SERVER',
    });
    expect(mocks.kvDelete).toHaveBeenCalledWith(
      'linkedin-profile-lookups:acc_0',
    );
  });

  it('keeps an account a connection uses again', async () => {
    await expect(
      linkedinRemoveUnipileAccountHandler({ unipileAccountId: 'acc_1' }),
    ).resolves.toEqual({
      removed: false,
      reason: 'Account is in use by a connection',
    });
    expect(mocks.deleteUnipileAccountOrThrow).not.toHaveBeenCalled();
  });

  it('keeps an account a connection added back with it uses before its channel exists', async () => {
    mocks.listMessageChannels.mockResolvedValue([]);

    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_1',
        connectedAccountId: 'removed-connection-id',
      }),
    ).resolves.toEqual({
      removed: false,
      reason: 'Account is in use by a connection',
    });
    expect(mocks.deleteUnipileAccountOrThrow).not.toHaveBeenCalled();
  });

  it('keeps an account connected again under the same connection', async () => {
    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_1',
        connectedAccountId: 'connection-id',
        disconnectedAt: '2026-12-16T10:00:00.000Z',
        attempt: 1,
      }),
    ).resolves.toEqual({
      removed: false,
      reason: 'Account is in use by a connection',
    });
    expect(mocks.deleteUnipileAccountOrThrow).not.toHaveBeenCalled();
  });

  it('checks again once the onConnect of an account connected again under the same connection had time to run', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2026-12-16T10:06:00.000Z');
    mockLinkedAt('2026-12-16T10:05:00.000Z');
    mocks.listMessageChannels.mockResolvedValue([
      { connectedAccountId: 'connection-id', isSyncEnabled: false },
    ]);

    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_1',
        connectedAccountId: 'connection-id',
        disconnectedAt: '2026-12-16T10:00:00.000Z',
        attempt: 1,
      }),
    ).resolves.toEqual({
      removed: false,
      reason: 'Waiting for the reconnect to finish',
    });
    expect(mocks.deleteUnipileAccountOrThrow).not.toHaveBeenCalled();
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          expect.objectContaining({
            payload: expect.objectContaining({ attempt: 2 }),
          }),
        ],
        delayMs: 14 * 60 * 1000,
      }),
    );
  });

  it('removes the account when a sign-in recorded after the disconnect never resumed the sync', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime('2026-12-16T10:30:00.000Z');
    mockLinkedAt('2026-12-16T10:05:00.000Z');
    mocks.listMessageChannels.mockResolvedValue([
      { connectedAccountId: 'connection-id', isSyncEnabled: false },
    ]);

    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_1',
        connectedAccountId: 'connection-id',
        disconnectedAt: '2026-12-16T10:00:00.000Z',
        attempt: 1,
      }),
    ).resolves.toEqual({ removed: true });
    expect(mocks.deleteUnipileAccountOrThrow).toHaveBeenCalledExactlyOnceWith(
      'acc_1',
    );
  });

  it('removes the account on retry although the disconnected connection is still listed with it', async () => {
    mockLinkedAt('2026-12-16T09:00:00.000Z');
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1', authFailedAt: null },
    ]);
    mocks.listMessageChannels.mockResolvedValue([
      { connectedAccountId: 'connection-id', isSyncEnabled: false },
    ]);

    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_1',
        connectedAccountId: 'connection-id',
        disconnectedAt: '2026-12-16T10:00:00.000Z',
        attempt: 1,
      }),
    ).resolves.toEqual({ removed: true });
    expect(mocks.deleteUnipileAccountOrThrow).toHaveBeenCalledExactlyOnceWith(
      'acc_1',
    );
  });

  it('removes an account only left on connections disconnected in Twenty or whose session ended', async () => {
    mocks.listConnections.mockResolvedValue([
      {
        id: 'archived-connection-id',
        externalAccountId: 'acc_1',
        authFailedAt: null,
      },
      {
        id: 'auth-failed-connection-id',
        externalAccountId: 'acc_1',
        authFailedAt: '2026-10-30T09:00:00.000Z',
      },
    ]);
    mocks.listMessageChannels.mockResolvedValue([
      { connectedAccountId: 'archived-connection-id', isSyncEnabled: false },
      { connectedAccountId: 'auth-failed-connection-id', isSyncEnabled: true },
    ]);

    await expect(
      linkedinRemoveUnipileAccountHandler({ unipileAccountId: 'acc_1' }),
    ).resolves.toEqual({ removed: true });
  });

  it('tries again later when Unipile refuses the removal', async () => {
    mocks.deleteUnipileAccountOrThrow.mockRejectedValue(new Error('429'));

    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_0',
        connectedAccountId: 'connection-id',
        disconnectedAt: '2026-12-16T10:00:00.000Z',
        attempt: 1,
      }),
    ).resolves.toEqual({ removed: false, reason: 'Retry scheduled' });
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          {
            jobId: `linkedin-remove-unipile-account-acc_0-${Date.parse('2026-12-16T10:00:00.000Z')}-2`,
            payload: {
              unipileAccountId: 'acc_0',
              connectedAccountId: 'connection-id',
              disconnectedAt: '2026-12-16T10:00:00.000Z',
              attempt: 2,
            },
          },
        ],
        delayMs: 10 * 60 * 1000,
      }),
    );
    expect(mocks.kvDelete).not.toHaveBeenCalled();
  });

  it('fails once every retry is spent', async () => {
    mocks.deleteUnipileAccountOrThrow.mockRejectedValue(new Error('500'));

    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_0',
        attempt: 5,
      }),
    ).rejects.toThrow('500');
    expect(mocks.enqueueJobs).not.toHaveBeenCalled();
  });
});
