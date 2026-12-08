import { type AppConnection, listConnections } from 'twenty-sdk/logic-function';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { hasMeetConnectionForGoogleAccount } from 'src/logic-functions/utils/has-meet-connection-for-google-account.util';

vi.mock('twenty-sdk/logic-function', () => ({ listConnections: vi.fn() }));

const buildConnection = ({
  id,
  externalAccountId,
}: Pick<AppConnection, 'id' | 'externalAccountId'>): AppConnection => ({
  id,
  providerName: 'google-meet-user',
  providerType: 'oauth',
  name: 'Google Meet',
  handle: 'ada@example.com',
  externalAccountId,
  scope: 'USER',
  visibility: 'user',
  userWorkspaceId: 'user-workspace-id',
  workspaceMemberId: null,
  scopes: [],
  authFailedAt: null,
  authFailedReason: null,
  accessToken: 'token',
});

describe('hasMeetConnectionForGoogleAccount', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(listConnections).mockResolvedValue([
      buildConnection({ id: 'first', externalAccountId: '1234567890' }),
      buildConnection({ id: 'second', externalAccountId: null }),
    ]);
  });

  it('should be true when a Meet connection of the workspace belongs to the Google account', async () => {
    await expect(hasMeetConnectionForGoogleAccount('1234567890')).resolves.toBe(
      true,
    );

    expect(listConnections).toHaveBeenCalledExactlyOnceWith({
      providerName: 'google-meet-user',
    });
  });

  it('should be false when no Meet connection of the workspace belongs to the Google account', async () => {
    await expect(hasMeetConnectionForGoogleAccount('0987654321')).resolves.toBe(
      false,
    );
  });
});
