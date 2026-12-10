import { isConnectedAccountUsableByWorkflow } from 'src/modules/workflow/common/utils/is-connected-account-usable-by-workflow.util';

const APPLICATION_ID = 'application-id';
const CREATOR_USER_WORKSPACE_ID = 'creator-user-workspace-id';

describe('isConnectedAccountUsableByWorkflow', () => {
  it.each([
    {
      title: 'a personal account of the workflow creator',
      connectedAccount: {
        applicationId: APPLICATION_ID,
        scope: 'USER' as const,
        userWorkspaceId: CREATOR_USER_WORKSPACE_ID,
      },
      expected: true,
    },
    {
      title: 'a workspace account of another member',
      connectedAccount: {
        applicationId: APPLICATION_ID,
        scope: 'WORKSPACE' as const,
        userWorkspaceId: 'other-user-workspace-id',
      },
      expected: true,
    },
    {
      title: 'a personal account of another member',
      connectedAccount: {
        applicationId: APPLICATION_ID,
        scope: 'USER' as const,
        userWorkspaceId: 'other-user-workspace-id',
      },
      expected: false,
    },
    {
      title: 'an account of another application',
      connectedAccount: {
        applicationId: 'other-application-id',
        scope: 'WORKSPACE' as const,
        userWorkspaceId: CREATOR_USER_WORKSPACE_ID,
      },
      expected: false,
    },
    { title: 'a missing account', connectedAccount: null, expected: false },
  ])('should return $expected for $title', ({ connectedAccount, expected }) => {
    expect(
      isConnectedAccountUsableByWorkflow({
        connectedAccount,
        applicationId: APPLICATION_ID,
        workflowCreatedByUserWorkspaceId: CREATOR_USER_WORKSPACE_ID,
      }),
    ).toBe(expected);
  });
});
