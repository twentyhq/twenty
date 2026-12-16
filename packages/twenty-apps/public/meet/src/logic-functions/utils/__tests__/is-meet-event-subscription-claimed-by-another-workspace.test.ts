import { kv } from 'twenty-sdk/logic-function';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { isMeetEventSubscriptionClaimedByAnotherWorkspace } from 'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util';

vi.mock('twenty-sdk/logic-function', () => ({ kv: { get: vi.fn() } }));

const SUBSCRIPTION = {
  subscriptionName: 'subscriptions/first',
  workspaceId: 'workspace-id',
};

describe('isMeetEventSubscriptionClaimedByAnotherWorkspace', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should be true when another workspace claimed the subscription', async () => {
    vi.mocked(kv.get).mockResolvedValue('other-workspace-id');

    await expect(
      isMeetEventSubscriptionClaimedByAnotherWorkspace(SUBSCRIPTION),
    ).resolves.toBe(true);

    expect(kv.get).toHaveBeenCalledExactlyOnceWith(
      'google-meet-event-subscription:subscriptions/first',
      { scope: 'SERVER' },
    );
  });

  it('should be false when the workspace claimed the subscription itself', async () => {
    vi.mocked(kv.get).mockResolvedValue('workspace-id');

    await expect(
      isMeetEventSubscriptionClaimedByAnotherWorkspace(SUBSCRIPTION),
    ).resolves.toBe(false);
  });

  it('should be false when nobody claimed the subscription', async () => {
    vi.mocked(kv.get).mockResolvedValue(null);

    await expect(
      isMeetEventSubscriptionClaimedByAnotherWorkspace(SUBSCRIPTION),
    ).resolves.toBe(false);
  });
});
