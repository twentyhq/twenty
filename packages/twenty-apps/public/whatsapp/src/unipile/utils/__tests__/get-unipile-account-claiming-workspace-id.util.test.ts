import { kv } from 'twenty-sdk/logic-function';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getUnipileAccountClaimingWorkspaceId } from 'src/unipile/utils/get-unipile-account-claiming-workspace-id.util';

vi.mock('twenty-sdk/logic-function', () => ({ kv: { get: vi.fn() } }));

describe('getUnipileAccountClaimingWorkspaceId', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('reads the workspace that claimed the account', async () => {
    vi.mocked(kv.get).mockResolvedValue('workspace-id');

    await expect(getUnipileAccountClaimingWorkspaceId('acc_1')).resolves.toBe(
      'workspace-id',
    );
    expect(kv.get).toHaveBeenCalledExactlyOnceWith('unipile-account:acc_1', {
      scope: 'SERVER',
    });
  });

  it('is null when nobody claimed the account', async () => {
    vi.mocked(kv.get).mockResolvedValue(null);

    await expect(
      getUnipileAccountClaimingWorkspaceId('acc_1'),
    ).resolves.toBeNull();
  });
});
