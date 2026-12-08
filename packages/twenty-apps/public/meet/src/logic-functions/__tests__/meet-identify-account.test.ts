import { beforeEach, describe, expect, it, vi } from 'vitest';

import { meetIdentifyAccountHandler } from 'src/logic-functions/meet-identify-account';
import { fetchMeetJson } from 'src/logic-functions/utils/fetch-meet-json.util';
import { findMeetEventSubscription } from 'src/logic-functions/utils/find-meet-event-subscription.util';
import { hasMeetConnectionForGoogleAccount } from 'src/logic-functions/utils/has-meet-connection-for-google-account.util';
import { isMeetEventSubscriptionClaimedByAnotherWorkspace } from 'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util';

vi.mock('src/logic-functions/utils/fetch-meet-json.util', () => ({
  fetchMeetJson: vi.fn(),
}));

vi.mock('src/logic-functions/utils/find-meet-event-subscription.util', () => ({
  findMeetEventSubscription: vi.fn(),
}));

vi.mock(
  'src/logic-functions/utils/has-meet-connection-for-google-account.util',
  () => ({ hasMeetConnectionForGoogleAccount: vi.fn() }),
);

vi.mock(
  'src/logic-functions/utils/is-meet-event-subscription-claimed-by-another-workspace.util',
  () => ({ isMeetEventSubscriptionClaimedByAnotherWorkspace: vi.fn() }),
);

const IDENTIFY_ACCOUNT_PAYLOAD = {
  connectionProviderId: 'connection-provider-id',
  connectionProviderName: 'google-meet-user',
  accessToken: 'token',
};
const CONTEXT = { workspaceId: 'workspace-id' };

describe('meetIdentifyAccountHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(findMeetEventSubscription).mockResolvedValue(undefined);
    vi.mocked(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).mockResolvedValue(false);
    vi.mocked(hasMeetConnectionForGoogleAccount).mockResolvedValue(false);
  });

  it('should return the Google account id, email and name of the token', async () => {
    vi.mocked(fetchMeetJson).mockResolvedValue({
      sub: '1234567890',
      email: 'jane@example.com',
      name: 'Jane Doe',
    });

    await expect(
      meetIdentifyAccountHandler(IDENTIFY_ACCOUNT_PAYLOAD, CONTEXT),
    ).resolves.toEqual({
      externalAccountId: '1234567890',
      handle: 'jane@example.com',
      name: 'Jane Doe',
    });

    expect(fetchMeetJson).toHaveBeenCalledExactlyOnceWith({
      accessToken: 'token',
      url: 'https://openidconnect.googleapis.com/v1/userinfo',
    });
    expect(findMeetEventSubscription).toHaveBeenCalledExactlyOnceWith({
      accessToken: 'token',
      googleUserId: '1234567890',
    });
  });

  it('should return only the account id when Google returns no email or name', async () => {
    vi.mocked(fetchMeetJson).mockResolvedValue({ sub: '1234567890' });

    await expect(
      meetIdentifyAccountHandler(IDENTIFY_ACCOUNT_PAYLOAD, CONTEXT),
    ).resolves.toEqual({ externalAccountId: '1234567890' });
  });

  it('should refuse the connection when Google returns no account id', async () => {
    vi.mocked(fetchMeetJson).mockResolvedValue({});

    await expect(
      meetIdentifyAccountHandler(IDENTIFY_ACCOUNT_PAYLOAD, CONTEXT),
    ).rejects.toMatchObject({ code: 'ACCOUNT_NOT_IDENTIFIED' });
  });

  it('should refuse an account whose Meet events another workspace receives', async () => {
    vi.mocked(fetchMeetJson).mockResolvedValue({ sub: '1234567890' });
    vi.mocked(findMeetEventSubscription).mockResolvedValue({
      name: 'subscriptions/existing',
    });
    vi.mocked(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).mockResolvedValue(true);

    await expect(
      meetIdentifyAccountHandler(IDENTIFY_ACCOUNT_PAYLOAD, CONTEXT),
    ).rejects.toMatchObject({
      code: 'ACCOUNT_CONNECTED_IN_ANOTHER_WORKSPACE',
      message:
        'This Google account is already connected to Meet in another workspace. Disconnect it there to connect it here.',
    });

    expect(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).toHaveBeenCalledExactlyOnceWith({
      subscriptionName: 'subscriptions/existing',
      workspaceId: 'workspace-id',
    });
    expect(hasMeetConnectionForGoogleAccount).toHaveBeenCalledExactlyOnceWith(
      '1234567890',
    );
  });

  it('should let a reconnect through when the account is already connected in this workspace', async () => {
    vi.mocked(fetchMeetJson).mockResolvedValue({ sub: '1234567890' });
    vi.mocked(findMeetEventSubscription).mockResolvedValue({
      name: 'subscriptions/existing',
    });
    vi.mocked(
      isMeetEventSubscriptionClaimedByAnotherWorkspace,
    ).mockResolvedValue(true);
    vi.mocked(hasMeetConnectionForGoogleAccount).mockResolvedValue(true);

    await expect(
      meetIdentifyAccountHandler(IDENTIFY_ACCOUNT_PAYLOAD, CONTEXT),
    ).resolves.toEqual({ externalAccountId: '1234567890' });
  });

  it('should accept an account whose subscription this workspace already holds', async () => {
    vi.mocked(fetchMeetJson).mockResolvedValue({ sub: '1234567890' });
    vi.mocked(findMeetEventSubscription).mockResolvedValue({
      name: 'subscriptions/existing',
    });

    await expect(
      meetIdentifyAccountHandler(IDENTIFY_ACCOUNT_PAYLOAD, CONTEXT),
    ).resolves.toEqual({ externalAccountId: '1234567890' });
  });
});
