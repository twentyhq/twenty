import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  enqueueJobs: vi.fn(),
  kvDelete: vi.fn(),
  deleteUnipileAccountOrThrow: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  listConnections: mocks.listConnections,
  enqueueJobs: mocks.enqueueJobs,
  kv: { delete: mocks.kvDelete },
}));

vi.mock('src/unipile/utils/delete-unipile-account-or-throw.util', () => ({
  deleteUnipileAccountOrThrow: mocks.deleteUnipileAccountOrThrow,
}));

const { linkedinRemoveUnipileAccountHandler } =
  await import('src/logic-functions/linkedin-remove-unipile-account');

describe('linkedinRemoveUnipileAccountHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mocks.listConnections.mockResolvedValue([
      { id: 'connection-id', externalAccountId: 'acc_1' },
    ]);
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

  it('tries again later when Unipile refuses the removal', async () => {
    mocks.deleteUnipileAccountOrThrow.mockRejectedValue(new Error('429'));

    await expect(
      linkedinRemoveUnipileAccountHandler({
        unipileAccountId: 'acc_0',
        attempt: 1,
      }),
    ).resolves.toEqual({ removed: false, reason: 'Retry scheduled' });
    expect(mocks.enqueueJobs).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        jobs: [
          {
            jobId: 'linkedin-remove-unipile-account-acc_0-2',
            payload: { unipileAccountId: 'acc_0', attempt: 2 },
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
