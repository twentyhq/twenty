import { isConnectedAccountUsableByWorkflow } from 'src/modules/workflow/common/utils/is-connected-account-usable-by-workflow.util';

const APPLICATION_ID = 'application-id';
const ACTING_USER_WORKSPACE_ID = 'acting-user-workspace-id';
const ACCOUNT_ID = 'account-id';

const buildAccount = (
  overrides: Partial<{
    applicationId: string;
    scope: 'USER' | 'WORKSPACE';
    userWorkspaceId: string;
    archivedAt: Date | null;
  }> = {},
) => ({
  id: ACCOUNT_ID,
  applicationId: APPLICATION_ID,
  scope: 'USER' as const,
  userWorkspaceId: ACTING_USER_WORKSPACE_ID,
  archivedAt: null,
  ...overrides,
});

describe('isConnectedAccountUsableByWorkflow', () => {
  it.each([
    {
      title: 'a personal account of the acting member',
      connectedAccount: buildAccount(),
      userWorkspaceId: ACTING_USER_WORKSPACE_ID,
      expected: true,
    },
    {
      title: 'a workspace account of another member',
      connectedAccount: buildAccount({
        scope: 'WORKSPACE',
        userWorkspaceId: 'other-member',
      }),
      userWorkspaceId: ACTING_USER_WORKSPACE_ID,
      expected: true,
    },
    {
      title: 'a personal account of another member',
      connectedAccount: buildAccount({ userWorkspaceId: 'other-member' }),
      userWorkspaceId: ACTING_USER_WORKSPACE_ID,
      expected: false,
    },
    {
      title: 'a personal account without an acting member',
      connectedAccount: buildAccount(),
      userWorkspaceId: null,
      expected: false,
    },
    {
      title: 'an account of another application',
      connectedAccount: buildAccount({
        applicationId: 'other-application-id',
      }),
      userWorkspaceId: ACTING_USER_WORKSPACE_ID,
      expected: false,
    },
    {
      title: 'an archived account',
      connectedAccount: buildAccount({ archivedAt: new Date() }),
      userWorkspaceId: ACTING_USER_WORKSPACE_ID,
      expected: false,
    },
    {
      title: 'a missing account',
      connectedAccount: null,
      userWorkspaceId: ACTING_USER_WORKSPACE_ID,
      expected: false,
    },
  ])(
    'should return $expected for $title',
    ({ connectedAccount, userWorkspaceId, expected }) => {
      expect(
        isConnectedAccountUsableByWorkflow({
          connectedAccount,
          applicationId: APPLICATION_ID,
          userWorkspaceId,
        }),
      ).toBe(expected);
    },
  );

  it('should accept a personal account the workflow consented to', () => {
    expect(
      isConnectedAccountUsableByWorkflow({
        connectedAccount: buildAccount({ userWorkspaceId: 'other-member' }),
        applicationId: APPLICATION_ID,
        userWorkspaceId: null,
        consentedConnectedAccountIds: [ACCOUNT_ID],
      }),
    ).toBe(true);
  });

  it('should refuse a consented account once archived', () => {
    expect(
      isConnectedAccountUsableByWorkflow({
        connectedAccount: buildAccount({ archivedAt: new Date() }),
        applicationId: APPLICATION_ID,
        userWorkspaceId: null,
        consentedConnectedAccountIds: [ACCOUNT_ID],
      }),
    ).toBe(false);
  });
});
