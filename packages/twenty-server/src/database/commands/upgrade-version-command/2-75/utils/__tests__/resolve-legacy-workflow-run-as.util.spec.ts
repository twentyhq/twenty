import { resolveLegacyWorkflowRunAs } from 'src/database/commands/upgrade-version-command/2-75/utils/resolve-legacy-workflow-run-as.util';

const resolve = (
  flatWorkflow: Partial<
    Parameters<typeof resolveLegacyWorkflowRunAs>[0]['flatWorkflow']
  >,
) =>
  resolveLegacyWorkflowRunAs({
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

describe('resolveLegacyWorkflowRunAs', () => {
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
