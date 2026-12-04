import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  listConnections: vi.fn(),
  consumeLinkedinProfileLookupOrThrow: vi.fn(),
  getUnipileLinkedinProfile: vi.fn(),
  createUnipileRelationRequest: vi.fn(),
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

vi.mock('src/unipile/utils/create-unipile-relation-request.util', () => ({
  createUnipileRelationRequest: mocks.createUnipileRelationRequest,
}));

const { linkedinSendConnectionRequestActionHandler } =
  await import('src/logic-functions/linkedin-send-connection-request-action');

const INPUT = { recipientProfileUrl: 'grace-hopper' };

const ADA_CONTEXT = { userWorkspaceId: 'ada-user-workspace-id' };

const GRACE_PERSONAL_CONNECTION = {
  id: 'connection-grace',
  name: 'Grace Personal',
  handle: 'https://www.linkedin.com/in/grace-personal',
  externalAccountId: 'acc_grace',
  scope: 'USER',
  userWorkspaceId: 'grace-user-workspace-id',
};

const SALES_WORKSPACE_CONNECTION = {
  id: 'connection-sales',
  name: 'Sales Team',
  handle: 'https://www.linkedin.com/in/sales-team',
  externalAccountId: 'acc_sales',
  scope: 'WORKSPACE',
  userWorkspaceId: 'grace-user-workspace-id',
};

const ADA_CONNECTION = {
  id: 'connection-ada',
  name: 'Ada Lovelace',
  handle: 'https://www.linkedin.com/in/ada-lovelace',
  externalAccountId: 'acc_ada',
  scope: 'USER',
  userWorkspaceId: 'ada-user-workspace-id',
};

describe('linkedinSendConnectionRequestActionHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.listConnections.mockResolvedValue([ADA_CONNECTION]);
    mocks.getUnipileLinkedinProfile.mockResolvedValue({
      id: 'ACoGRACE',
      display_name: 'Grace Hopper',
    });
    mocks.createUnipileRelationRequest.mockResolvedValue('invitation-1');
  });

  it('sends a connection request with its note to the profile', async () => {
    const result = await linkedinSendConnectionRequestActionHandler(
      {
        recipientProfileUrl: 'https://www.linkedin.com/in/grace-hopper/',
        note: '  Nice meeting you  ',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({ success: true, invitationId: 'invitation-1' });
    expect(
      mocks.consumeLinkedinProfileLookupOrThrow,
    ).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ unipileAccountId: 'acc_ada' }),
    );
    expect(mocks.getUnipileLinkedinProfile).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'grace-hopper',
    });
    expect(mocks.createUnipileRelationRequest).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'ACoGRACE',
      message: 'Nice meeting you',
    });
  });

  it('sends the request without a note when none is given', async () => {
    await linkedinSendConnectionRequestActionHandler(
      {
        recipientProfileUrl: 'grace-hopper',
        note: '   ',
      },
      ADA_CONTEXT,
    );

    expect(mocks.createUnipileRelationRequest).toHaveBeenCalledExactlyOnceWith({
      accountId: 'acc_ada',
      userId: 'ACoGRACE',
      message: undefined,
    });
  });

  it('reports a sender that matches no connected account', async () => {
    const result = await linkedinSendConnectionRequestActionHandler(
      {
        sender: 'Alan Turing',
        recipientProfileUrl: 'grace-hopper',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error:
        'No LinkedIn account you can send from matches "Alan Turing". Available accounts: Ada Lovelace.',
    });
    expect(mocks.createUnipileRelationRequest).not.toHaveBeenCalled();
  });

  it('rejects a recipient that is not a LinkedIn profile', async () => {
    const result = await linkedinSendConnectionRequestActionHandler(
      {
        recipientProfileUrl: 'https://www.linkedin.com/company/twenty',
      },
      ADA_CONTEXT,
    );

    expect(result.success).toBe(false);
    expect(mocks.listConnections).not.toHaveBeenCalled();
  });

  it('reports a Unipile failure instead of throwing', async () => {
    mocks.createUnipileRelationRequest.mockRejectedValue(
      new Error(
        'Unipile send relation request failed (422): already connected',
      ),
    );

    const result = await linkedinSendConnectionRequestActionHandler(
      {
        recipientProfileUrl: 'grace-hopper',
      },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error: 'Unipile send relation request failed (422): already connected',
    });
  });

  it("never sends from another member's personal account", async () => {
    mocks.listConnections.mockResolvedValue([
      ADA_CONNECTION,
      GRACE_PERSONAL_CONNECTION,
    ]);

    const result = await linkedinSendConnectionRequestActionHandler(
      { ...INPUT, sender: 'Grace Personal' },
      ADA_CONTEXT,
    );

    expect(result).toEqual({
      success: false,
      error:
        'No LinkedIn account you can send from matches "Grace Personal". Available accounts: Ada Lovelace.',
    });
    expect(mocks.createUnipileRelationRequest).not.toHaveBeenCalled();
  });

  it('only sends from workspace-wide accounts when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([
      GRACE_PERSONAL_CONNECTION,
      SALES_WORKSPACE_CONNECTION,
    ]);

    const result = await linkedinSendConnectionRequestActionHandler(INPUT, {
      userWorkspaceId: null,
    });

    expect(result.success).toBe(true);
    expect(mocks.createUnipileRelationRequest).toHaveBeenCalledTimes(1);
    expect(mocks.createUnipileRelationRequest).not.toHaveBeenCalledWith(
      expect.objectContaining({ accountId: 'acc_grace' }),
    );
  });

  it('refuses personal accounts when the run has no member', async () => {
    mocks.listConnections.mockResolvedValue([GRACE_PERSONAL_CONNECTION]);

    const result = await linkedinSendConnectionRequestActionHandler(INPUT, {
      userWorkspaceId: null,
    });

    expect(result.success).toBe(false);
    expect(mocks.createUnipileRelationRequest).not.toHaveBeenCalled();
  });
});
