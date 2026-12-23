import { isServerAdminAtWorkspaceLimit } from 'src/engine/core-modules/user-workspace/utils/is-server-admin-at-workspace-limit.util';

const serverAdmin = { canImpersonate: false, canAccessFullAdminPanel: true };
const serverImpersonator = {
  canImpersonate: true,
  canAccessFullAdminPanel: false,
};
const regularUser = { canImpersonate: false, canAccessFullAdminPanel: false };

describe('isServerAdminAtWorkspaceLimit', () => {
  it.each([
    ['a full admin', serverAdmin],
    ['a user with impersonation access', serverImpersonator],
  ])('should be true for %s who already has a workspace', (_, user) => {
    expect(
      isServerAdminAtWorkspaceLimit({
        user,
        userWorkspaceCount: 1,
        isServerAdminLimitedToOneWorkspace: true,
      }),
    ).toBe(true);
  });

  it('should be false for a server admin without a workspace', () => {
    expect(
      isServerAdminAtWorkspaceLimit({
        user: serverAdmin,
        userWorkspaceCount: 0,
        isServerAdminLimitedToOneWorkspace: true,
      }),
    ).toBe(false);
  });

  it('should be false for a user without server admin access', () => {
    expect(
      isServerAdminAtWorkspaceLimit({
        user: regularUser,
        userWorkspaceCount: 1,
        isServerAdminLimitedToOneWorkspace: true,
      }),
    ).toBe(false);
  });

  it('should be false when the limit is disabled', () => {
    expect(
      isServerAdminAtWorkspaceLimit({
        user: serverAdmin,
        userWorkspaceCount: 1,
        isServerAdminLimitedToOneWorkspace: false,
      }),
    ).toBe(false);
  });
});
