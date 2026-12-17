import { hasRoleWideAccessToPermissionFlag } from 'src/engine/permissions/role/utils/has-role-wide-access-to-permission-flag.util';

describe('hasRoleWideAccessToPermissionFlag', () => {
  it('grants settings flags through canUpdateAllSettings only', () => {
    expect(
      hasRoleWideAccessToPermissionFlag({
        role: { canUpdateAllSettings: true, canAccessAllTools: false },
        permissionType: 'settings',
      }),
    ).toBe(true);

    expect(
      hasRoleWideAccessToPermissionFlag({
        role: { canUpdateAllSettings: false, canAccessAllTools: true },
        permissionType: 'settings',
      }),
    ).toBe(false);
  });

  it('grants tool flags through canAccessAllTools only', () => {
    expect(
      hasRoleWideAccessToPermissionFlag({
        role: { canUpdateAllSettings: false, canAccessAllTools: true },
        permissionType: 'tool',
      }),
    ).toBe(true);

    expect(
      hasRoleWideAccessToPermissionFlag({
        role: { canUpdateAllSettings: true, canAccessAllTools: false },
        permissionType: 'tool',
      }),
    ).toBe(false);
  });
});
