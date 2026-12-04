import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  getUserProfile: vi.fn(),
  wait: vi.fn(),
}));

vi.mock('@unipile/sdk', () => ({
  UnipileUsers: class {
    getUserProfile = mocks.getUserProfile;
  },
}));

vi.mock('src/unipile/utils/get-unipile-request-options.util', () => ({
  getUnipileRequestOptions: () => ({}),
}));

vi.mock('src/utils/wait.util', () => ({ wait: mocks.wait }));

const { getUnipileUser } =
  await import('src/unipile/utils/get-unipile-user.util');
const { UnipileRateLimitError } =
  await import('src/unipile/utils/request-unipile.util');

describe('getUnipileUser', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fails at once when rate limited instead of outliving the action timeout', async () => {
    mocks.getUserProfile.mockRejectedValue({
      status: 429,
      title: 'Too many requests',
    });

    await expect(
      getUnipileUser({
        accountId: 'acc_ada',
        userId: 'grace',
        deadlineAtMs: Date.now(),
      }),
    ).rejects.toBeInstanceOf(UnipileRateLimitError);
    expect(mocks.getUserProfile).toHaveBeenCalledOnce();
    expect(mocks.wait).not.toHaveBeenCalled();
  });

  it('keeps the LinkedIn fields of the profile and drops malformed ones', async () => {
    mocks.getUserProfile.mockResolvedValue({
      data: {
        id: 'ACoGRACE',
        object: 'UserProfile',
        type: 'individual',
        display_name: 'Grace Hopper',
        public_identifier: 'grace-hopper',
        description: 'Rear admiral',
        specifics: {
          network_distance: 'SECOND_DEGREE',
          relation_request: { type: 'sent', id: 'invitation-1' },
          notify_visit_token: 'visit-token',
          can_send_inmail: true,
          is_premium: 'yes',
        },
      },
    });

    await expect(
      getUnipileUser({
        accountId: 'acc_ada',
        userId: 'grace',
        deadlineAtMs: Date.now(),
      }),
    ).resolves.toEqual({
      id: 'ACoGRACE',
      display_name: 'Grace Hopper',
      public_identifier: 'grace-hopper',
      description: 'Rear admiral',
      specifics: {
        network_distance: 'SECOND_DEGREE',
        relation_request: { type: 'sent', id: 'invitation-1' },
        notify_visit_token: 'visit-token',
        can_send_inmail: true,
      },
    });
  });
});
