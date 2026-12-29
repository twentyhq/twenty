import { findWorkspaceIdsWithConflictingRoleAccess } from 'src/database/commands/oauth-application-cleanup/utils/find-workspace-ids-with-conflicting-role-access.util';

const CLAUDE = { id: 'claude', workspaceId: 'workspace-a' };
const CLAUDE_CODE = { id: 'claude-code', workspaceId: 'workspace-a' };

const buildRoleApplication = ({
  authorizedApplicationId,
  canAccessApplication,
  canAccessAllPermissionFlags = canAccessApplication,
  canAccessAllApplications,
}: {
  authorizedApplicationId: string;
  canAccessApplication: boolean;
  canAccessAllPermissionFlags?: boolean;
  canAccessAllApplications: boolean;
}) => ({
  roleId: 'member',
  authorizedApplicationId,
  canAccessApplication,
  canAccessAllPermissionFlags,
  role: { canAccessAllApplications },
});

describe('findWorkspaceIdsWithConflictingRoleAccess', () => {
  it.each([
    [
      'blocks one of them',
      [
        buildRoleApplication({
          authorizedApplicationId: 'claude-code',
          canAccessApplication: false,
          canAccessAllApplications: true,
        }),
      ],
    ],
    [
      'allows one of them only',
      [
        buildRoleApplication({
          authorizedApplicationId: 'claude',
          canAccessApplication: true,
          canAccessAllApplications: false,
        }),
      ],
    ],
    [
      'limits one of them',
      [
        buildRoleApplication({
          authorizedApplicationId: 'claude',
          canAccessApplication: true,
          canAccessAllPermissionFlags: false,
          canAccessAllApplications: true,
        }),
      ],
    ],
  ])(
    'returns the workspace when a role %s',
    (_description, roleApplications) => {
      expect(
        findWorkspaceIdsWithConflictingRoleAccess({
          applications: [CLAUDE, CLAUDE_CODE],
          roleApplications,
        }),
      ).toEqual(['workspace-a']);
    },
  );

  it('accepts a role that treats them all the same', () => {
    expect(
      findWorkspaceIdsWithConflictingRoleAccess({
        applications: [CLAUDE, CLAUDE_CODE],
        roleApplications: ['claude', 'claude-code'].map(
          (authorizedApplicationId) =>
            buildRoleApplication({
              authorizedApplicationId,
              canAccessApplication: false,
              canAccessAllApplications: true,
            }),
        ),
      }),
    ).toEqual([]);
  });

  it('accepts a role that blocks the only application of a workspace', () => {
    expect(
      findWorkspaceIdsWithConflictingRoleAccess({
        applications: [CLAUDE],
        roleApplications: [
          buildRoleApplication({
            authorizedApplicationId: 'claude',
            canAccessApplication: false,
            canAccessAllApplications: true,
          }),
        ],
      }),
    ).toEqual([]);
  });
});
