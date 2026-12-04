import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileLinkedinProfile: vi.fn(),
  visitUnipileUserProfile: vi.fn(),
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

vi.mock('src/unipile/utils/visit-unipile-user-profile.util', () => ({
  visitUnipileUserProfile: mocks.visitUnipileUserProfile,
}));

const { linkedinVisitProfileActionHandler } =
  await import('src/logic-functions/linkedin-visit-profile-action');

const CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const INPUT = {
  recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper',
};

const GRACE_PROFILE = {
  id: 'ACoGRACE',
  display_name: 'Grace Hopper',
  specifics: {},
};

describe('linkedinVisitProfileActionHandler', () => {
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

  it('visits the profile with its visit token', async () => {
    mocks.getUnipileLinkedinProfile.mockResolvedValue({
      ...GRACE_PROFILE,
      specifics: { notify_visit_token: 'visit-token' },
    });

    const result = await linkedinVisitProfileActionHandler(INPUT, CONTEXT);

    expect(result).toEqual({ success: true });
    expect(mocks.visitUnipileUserProfile).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      notifyVisitToken: 'visit-token',
    });
  });

  it('fails when LinkedIn gives no visit token', async () => {
    const result = await linkedinVisitProfileActionHandler(INPUT, CONTEXT);

    expect(result).toEqual({
      success: false,
      error: 'LinkedIn does not allow notifying a visit to Grace Hopper',
    });
    expect(mocks.visitUnipileUserProfile).not.toHaveBeenCalled();
  });
});
