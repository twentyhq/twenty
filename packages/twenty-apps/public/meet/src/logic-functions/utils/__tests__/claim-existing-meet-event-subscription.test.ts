import { kv } from 'twenty-sdk/logic-function';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { claimExistingMeetEventSubscription } from 'src/logic-functions/utils/claim-existing-meet-event-subscription.util';
import { claimMeetEventSubscription } from 'src/logic-functions/utils/claim-meet-event-subscription.util';

vi.mock('twenty-sdk/logic-function', () => ({ kv: { get: vi.fn() } }));

vi.mock(
  'src/logic-functions/utils/claim-meet-event-subscription.util',
  () => ({ claimMeetEventSubscription: vi.fn() }),
);

const CLAIM = {
  subscriptionName: 'subscriptions/first',
  workspaceId: 'workspace-id',
};

describe('claimExistingMeetEventSubscription', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should claim the subscription for the workspace', async () => {
    await expect(claimExistingMeetEventSubscription(CLAIM)).resolves.toBe(
      true,
    );

    expect(claimMeetEventSubscription).toHaveBeenCalledExactlyOnceWith(
      'subscriptions/first',
    );
    expect(kv.get).not.toHaveBeenCalled();
  });

  it('should not claim a subscription another workspace holds', async () => {
    vi.mocked(claimMeetEventSubscription).mockRejectedValueOnce(
      new Error('kv.set() failed: already claimed by another workspace'),
    );
    vi.mocked(kv.get).mockResolvedValue('other-workspace-id');

    await expect(claimExistingMeetEventSubscription(CLAIM)).resolves.toBe(
      false,
    );

    expect(kv.get).toHaveBeenCalledExactlyOnceWith(
      'google-meet-event-subscription:subscriptions/first',
      { scope: 'SERVER' },
    );
  });

  it('should fail when the claim fails for another reason', async () => {
    const claimError = new Error('kv.set() failed: HTTP 500');

    vi.mocked(claimMeetEventSubscription).mockRejectedValueOnce(claimError);
    vi.mocked(kv.get).mockResolvedValue(null);

    await expect(claimExistingMeetEventSubscription(CLAIM)).rejects.toBe(
      claimError,
    );
  });
});
