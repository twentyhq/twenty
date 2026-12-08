import { getConnection, kv } from 'twenty-sdk/logic-function';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { meetCheckConnectionHandler } from 'src/logic-functions/meet-check-connection';
import { findMeetEventSubscription } from 'src/logic-functions/utils/find-meet-event-subscription.util';
import { isMeetEventSubscriptionClaimedByAnotherWorkspace } from 'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util';

vi.mock('twenty-sdk/logic-function', () => ({
  getConnection: vi.fn(),
  kv: { get: vi.fn() },
}));

vi.mock('src/logic-functions/utils/find-meet-event-subscription.util', () => ({
  findMeetEventSubscription: vi.fn(),
}));

vi.mock(
  'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util',
  () => ({ isMeetEventSubscriptionClaimedByAnotherWorkspace: vi.fn() }),
);

const PAYLOAD = {
  connectionProviderId: 'connection-provider-id',
  connectionProviderName: 'google-meet-user',
  connectedAccountId: 'connected-account-id',
};
const CONTEXT = { workspaceId: 'workspace-id' };

describe('meetCheckConnectionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(kv.get).mockResolvedValue(null);
    vi.mocked(getConnection, { partial: true }).mockResolvedValue({
      id: 'connected-account-id',
      accessToken: 'token',
      externalAccountId: '1234567890',
    });
    vi.mocked(findMeetEventSubscription).mockResolvedValue({
      name: 'subscriptions/existing',
    });
    vi.mocked(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).mockResolvedValue(false);
  });

  it('should report a connection that receives live events as connected', async () => {
    vi.mocked(kv.get).mockResolvedValue('subscriptions/existing');

    await expect(meetCheckConnectionHandler(PAYLOAD, CONTEXT)).resolves.toEqual(
      { status: 'OK' },
    );

    expect(kv.get).toHaveBeenCalledExactlyOnceWith(
      'google-meet-connection-subscription:connected-account-id',
    );
    expect(getConnection).not.toHaveBeenCalled();
  });

  it('should explain the delay when another workspace receives the live events', async () => {
    vi.mocked(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).mockResolvedValue(true);

    await expect(
      meetCheckConnectionHandler(PAYLOAD, CONTEXT),
    ).resolves.toMatchObject({
      status: 'INFO',
      title: 'Calls can take up to a day to appear',
    });

    expect(findMeetEventSubscription).toHaveBeenCalledExactlyOnceWith({
      accessToken: 'token',
      googleUserId: '1234567890',
    });
    expect(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).toHaveBeenCalledExactlyOnceWith({
      subscriptionName: 'subscriptions/existing',
      workspaceId: 'workspace-id',
    });
  });

  it('should report connected when no other workspace holds the subscription', async () => {
    await expect(meetCheckConnectionHandler(PAYLOAD, CONTEXT)).resolves.toEqual(
      { status: 'OK' },
    );
  });

  it('should ask to reconnect a connection without Google account id', async () => {
    vi.mocked(getConnection, { partial: true }).mockResolvedValue({
      id: 'connected-account-id',
      accessToken: 'token',
      externalAccountId: null,
    });

    await expect(
      meetCheckConnectionHandler(PAYLOAD, CONTEXT),
    ).resolves.toMatchObject({
      status: 'WARNING',
      title: 'Reconnect this Google account',
    });

    expect(findMeetEventSubscription).not.toHaveBeenCalled();
  });

  it('should report connected when the Google account has no subscription', async () => {
    vi.mocked(findMeetEventSubscription).mockResolvedValue(undefined);

    await expect(meetCheckConnectionHandler(PAYLOAD, CONTEXT)).resolves.toEqual(
      { status: 'OK' },
    );

    expect(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).not.toHaveBeenCalled();
  });
});
