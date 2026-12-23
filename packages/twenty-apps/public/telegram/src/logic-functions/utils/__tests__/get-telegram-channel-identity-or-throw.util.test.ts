import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TELEGRAM_ACCOUNT_PROFILE_REQUEST_TIMEOUT_MILLISECONDS } from 'src/constants/telegram-sync';
import { getTelegramChannelIdentityOrThrow } from 'src/logic-functions/utils/get-telegram-channel-identity-or-throw.util';
import { UnipileRateLimitError } from 'src/unipile/utils/request-unipile.util';

const mocks = vi.hoisted(() => ({
  getUnipileAccount: vi.fn(),
  getUnipileUser: vi.fn(),
}));

vi.mock('src/unipile/utils/get-unipile-account.util', () => ({
  getUnipileAccount: mocks.getUnipileAccount,
}));

vi.mock('src/unipile/utils/get-unipile-user.util', () => ({
  getUnipileUser: mocks.getUnipileUser,
}));

describe('getTelegramChannelIdentityOrThrow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getUnipileAccount.mockResolvedValue({
      id: 'acc_1',
      name: 'Jane Doe',
      user_id: '42',
    });
  });

  it('uses the username of the profile', async () => {
    mocks.getUnipileUser.mockResolvedValue({
      id: '42',
      public_identifier: 'Jane_Doe',
      display_name: 'Jane Doe',
    });

    await expect(getTelegramChannelIdentityOrThrow('acc_1')).resolves.toEqual({
      handle: 'jane_doe',
      displayName: 'Jane Doe',
    });
  });

  it('bounds the profile lookup and falls back to the account user id when it fails', async () => {
    const now = Date.now();

    vi.spyOn(Date, 'now').mockReturnValue(now);
    mocks.getUnipileUser.mockRejectedValue(
      new UnipileRateLimitError('rate limited', 60),
    );

    await expect(getTelegramChannelIdentityOrThrow('acc_1')).resolves.toEqual({
      handle: '42',
      displayName: 'Jane Doe',
    });
    expect(mocks.getUnipileUser).toHaveBeenCalledWith({
      accountId: 'acc_1',
      userId: 'me',
      deadlineAtMs: now + TELEGRAM_ACCOUNT_PROFILE_REQUEST_TIMEOUT_MILLISECONDS,
    });

    vi.restoreAllMocks();
  });
});
