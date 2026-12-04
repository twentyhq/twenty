import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileLinkedinProfile: vi.fn(),
  followUnipileUser: vi.fn(),
}));

vi.mock('twenty-sdk/define', () => ({
  defineLogicFunction: (config: unknown) => config,
}));

vi.mock('twenty-sdk/logic-function', () => ({
  jsonSchemaToInputSchema: (schema: unknown) => schema,
  listConnections: mocks.listConnections,
}));

vi.mock(
  'src/logic-functions/utils/consume-linkedin-profile-lookup-or-throw.util',
  () => ({
    consumeLinkedinProfileLookupOrThrow:
      mocks.consumeLinkedinProfileLookupOrThrow,
  }),
);

vi.mock('src/unipile/utils/get-unipile-linkedin-profile.util', () => ({
  getUnipileLinkedinProfile: mocks.getUnipileLinkedinProfile,
}));

vi.mock('src/unipile/utils/follow-unipile-user.util', () => ({
  followUnipileUser: mocks.followUnipileUser,
}));

const { linkedinFollowProfileActionHandler } =
  await import('src/logic-functions/linkedin-follow-profile-action');

const CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const INPUT = {
  recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper',
};

const GRACE_PROFILE = {
  id: 'ACoGRACE',
  display_name: 'Grace Hopper',
  specifics: {},
};

describe('linkedinFollowProfileActionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listConnections.mockResolvedValue([
      {
        id: 'connection-ada',
        name: 'Ada Lovelace',
        handle: 'https://www.linkedin.com/in/ada-lovelace',
        externalAccountId: 'acc_ada',
        scope: 'USER',
        userWorkspaceId: 'ada-user-workspace-id',
      },
    ]);
    mocks.getUnipileLinkedinProfile.mockResolvedValue(GRACE_PROFILE);
  });

  it('follows the profile', async () => {
    const result = await linkedinFollowProfileActionHandler(INPUT, CONTEXT);

    expect(result).toEqual({ success: true });
    expect(mocks.followUnipileUser).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'ACoGRACE',
    });
  });

  it('does not act for a member with no LinkedIn account', async () => {
    const result = await linkedinFollowProfileActionHandler(INPUT, {
      userWorkspaceId: 'grace-user-workspace-id',
    });

    expect(result).toEqual({
      success: false,
      error: 'Connect your LinkedIn account before running this action.',
    });
    expect(mocks.followUnipileUser).not.toHaveBeenCalled();
  });
});
