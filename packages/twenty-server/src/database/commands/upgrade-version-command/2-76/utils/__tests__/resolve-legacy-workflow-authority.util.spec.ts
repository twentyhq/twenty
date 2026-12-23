import { resolveLegacyWorkflowAuthority } from 'src/database/commands/upgrade-version-command/2-76/utils/resolve-legacy-workflow-authority.util';

const resolve = (
  flatWorkflow: Partial<
    Parameters<typeof resolveLegacyWorkflowAuthority>[0]['flatWorkflow']
  >,
) =>
  resolveLegacyWorkflowAuthority({
    flatWorkflow: {
      id: 'workflow-id',
      applicationId: 'custom-application-id',
      createdByUserWorkspaceId: null,
      ...flatWorkflow,
    },
    workspaceCustomApplicationId: 'custom-application-id',
    flatWorkspaceMemberMaps: {
      idByUserWorkspaceId: { 'user-workspace-id': 'member-id' },
    },
  });

describe('resolveLegacyWorkflowAuthority', () => {
  it('keeps running as its creator', () => {
    expect(resolve({ createdByUserWorkspaceId: 'user-workspace-id' })).toEqual({
      type: 'workspaceMember',
      workspaceMemberId: 'member-id',
    });
  });

  it.each([null, 'departed-user-workspace-id'])(
    'runs with its own role when created by %s',
    (createdByUserWorkspaceId) => {
      expect(resolve({ createdByUserWorkspaceId })).toEqual({
        type: 'workflow',
        workflowId: 'workflow-id',
      });
    },
  );

  it('keeps running as the application that declares it', () => {
    expect(
      resolve({
        applicationId: 'other-application-id',
        createdByUserWorkspaceId: 'user-workspace-id',
      }),
    ).toEqual({ type: 'application' });
  });
});
