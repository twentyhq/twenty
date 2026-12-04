import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileLinkedinProfile: vi.fn(),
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

const { linkedinGetProfileActionHandler } =
  await import('src/logic-functions/linkedin-get-profile-action');

const CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const INPUT = {
  recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper',
};

const GRACE_PROFILE = {
  id: 'ACoGRACE',
  display_name: 'Grace Hopper',
  specifics: {},
};

describe('linkedinGetProfileActionHandler', () => {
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

  it('reads the profile and tells whether the person is a connection', async () => {
    mocks.getUnipileLinkedinProfile.mockResolvedValue({
      ...GRACE_PROFILE,
      public_identifier: 'grace-hopper',
      first_name: 'Grace',
      last_name: 'Hopper',
      description: 'Rear Admiral',
      specifics: { network_distance: 'FIRST_DEGREE', is_premium: true },
    });

    const result = await linkedinGetProfileActionHandler(INPUT, CONTEXT);

    expect(result).toEqual(
      expect.objectContaining({
        success: true,
        providerId: 'ACoGRACE',
        publicIdentifier: 'grace-hopper',
        headline: 'Rear Admiral',
        networkDistance: 'FIRST_DEGREE',
        isConnected: true,
        hasPendingConnectionRequest: false,
        isPremium: true,
      }),
    );
    expect(mocks.getUnipileLinkedinProfile).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'grace-hopper',
    });
  });

  it('flags a connection request still pending', async () => {
    mocks.getUnipileLinkedinProfile.mockResolvedValue({
      ...GRACE_PROFILE,
      specifics: {
        network_distance: 'SECOND_DEGREE',
        relation_request: { type: 'sent', id: 'invitation-1' },
      },
    });

    const result = await linkedinGetProfileActionHandler(INPUT, CONTEXT);

    expect(result).toEqual(
      expect.objectContaining({
        isConnected: false,
        hasPendingConnectionRequest: true,
      }),
    );
  });

  it('reports a profile lookup over the daily limit instead of throwing', async () => {
    mocks.consumeLinkedinProfileLookupOrThrow.mockRejectedValue(
      new Error(
        'LinkedIn account acc_ada used its 90 profile lookups of the day',
      ),
    );

    const result = await linkedinGetProfileActionHandler(INPUT, CONTEXT);

    expect(result).toEqual({
      success: false,
      error: 'LinkedIn account acc_ada used its 90 profile lookups of the day',
    });
    expect(mocks.getUnipileLinkedinProfile).not.toHaveBeenCalled();
  });
});
