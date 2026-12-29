import { findWorkspaceIdsWithConflictingOwnRoles } from 'src/database/commands/oauth-application-cleanup/utils/find-workspace-ids-with-conflicting-own-roles.util';

const CLAUDE = { id: 'claude', workspaceId: 'workspace-a' };
const CLAUDE_CODE = { id: 'claude-code', workspaceId: 'workspace-a' };

describe('findWorkspaceIdsWithConflictingOwnRoles', () => {
  it('finds the workspace where one of the merging applications is limited', () => {
    expect(
      findWorkspaceIdsWithConflictingOwnRoles({
        applications: [CLAUDE, CLAUDE_CODE],
        ownRoles: [
          { applicationId: 'claude', isLimited: false },
          { applicationId: 'claude-code', isLimited: true },
        ],
      }),
    ).toEqual(['workspace-a']);
  });

  it('leaves out applications that all have full access', () => {
    expect(
      findWorkspaceIdsWithConflictingOwnRoles({
        applications: [CLAUDE, CLAUDE_CODE],
        ownRoles: [{ applicationId: 'claude', isLimited: false }],
      }),
    ).toEqual([]);
  });

  it('leaves out a limited application alone in its workspace, which keeps its role', () => {
    expect(
      findWorkspaceIdsWithConflictingOwnRoles({
        applications: [CLAUDE],
        ownRoles: [{ applicationId: 'claude', isLimited: true }],
      }),
    ).toEqual([]);
  });
});
