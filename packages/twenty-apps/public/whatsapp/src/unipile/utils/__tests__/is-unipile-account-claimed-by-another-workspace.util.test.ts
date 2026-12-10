import { kv } from 'twenty-sdk/logic-function';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { isUnipileAccountClaimedByAnotherWorkspace } from 'src/unipile/utils/is-unipile-account-claimed-by-another-workspace.util';

vi.mock('twenty-sdk/logic-function', () => ({ kv: { get: vi.fn() } }));

const ACCOUNT = { accountId: 'acc_1', workspaceId: 'workspace-id' };

describe('isUnipileAccountClaimedByAnotherWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should be true when another workspace claimed the account', async () => {
    vi.mocked(kv.get).mockResolvedValue('other-workspace-id');

    await expect(
      isUnipileAccountClaimedByAnotherWorkspace(ACCOUNT),
    ).resolves.toBe(true);

    expect(kv.get).toHaveBeenCalledExactlyOnceWith('unipile-account:acc_1', {
      scope: 'SERVER',
    });
  });

  it('should be false when the workspace claimed the account itself', async () => {
    vi.mocked(kv.get).mockResolvedValue('workspace-id');

    await expect(
      isUnipileAccountClaimedByAnotherWorkspace(ACCOUNT),
    ).resolves.toBe(false);
  });

  it('should be false when nobody claimed the account', async () => {
    vi.mocked(kv.get).mockResolvedValue(null);

    await expect(
      isUnipileAccountClaimedByAnotherWorkspace(ACCOUNT),
    ).resolves.toBe(false);
  });
});
