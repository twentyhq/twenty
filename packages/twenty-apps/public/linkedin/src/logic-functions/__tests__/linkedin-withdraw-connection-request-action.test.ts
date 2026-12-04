import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileLinkedinProfile: vi.fn(),
  cancelUnipileRelationRequest: vi.fn(),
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

vi.mock('src/unipile/utils/cancel-unipile-relation-request.util', () => ({
  cancelUnipileRelationRequest: mocks.cancelUnipileRelationRequest,
}));

const { linkedinWithdrawConnectionRequestActionHandler } =
  await import('src/logic-functions/linkedin-withdraw-connection-request-action');

const CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const INPUT = {
  recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper',
};

const GRACE_PROFILE = {
  id: 'ACoGRACE',
  display_name: 'Grace Hopper',
  specifics: {},
};

describe('linkedinWithdrawConnectionRequestActionHandler', () => {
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

  it('withdraws the pending request sent to the profile', async () => {
    mocks.getUnipileLinkedinProfile.mockResolvedValue({
      ...GRACE_PROFILE,
      specifics: { relation_request: { type: 'sent', id: 'invitation-1' } },
    });

    const result = await linkedinWithdrawConnectionRequestActionHandler(
      INPUT,
      CONTEXT,
    );

    expect(result).toEqual({ success: true, withdrawn: true });
    expect(mocks.cancelUnipileRelationRequest).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      requestId: 'invitation-1',
    });
  });

  it('leaves a request received from the person untouched', async () => {
    mocks.getUnipileLinkedinProfile.mockResolvedValue({
      ...GRACE_PROFILE,
      specifics: { relation_request: { type: 'received', id: 'invitation-2' } },
    });

    const result = await linkedinWithdrawConnectionRequestActionHandler(
      INPUT,
      CONTEXT,
    );

    expect(result).toEqual({ success: true, withdrawn: false });
    expect(mocks.cancelUnipileRelationRequest).not.toHaveBeenCalled();
  });
});
