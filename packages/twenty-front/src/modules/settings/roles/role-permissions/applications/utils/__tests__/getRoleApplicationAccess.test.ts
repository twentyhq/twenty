import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';

const EXA = {
  id: 'exa-id',
  universalIdentifier: 'exa',
  kind: 'installed' as const,
};
const CUSTOM = {
  id: 'custom-id',
  universalIdentifier: 'workspace-custom',
  kind: 'workspaceCustom' as const,
};

const EXA_ENTRY = {
  id: 'exa-entry-id',
  roleId: 'role-id',
  authorizedApplicationId: 'exa-id',
  canAccessApplication: true,
  canAccessAllPermissionFlags: false,
};

describe('getRoleApplicationAccess', () => {
  it('reads the entry of an app that has one', () => {
    expect(
      getRoleApplicationAccess({
        role: {
          canAccessAllApplications: false,
          roleApplications: [EXA_ENTRY],
        },
        application: EXA,
      }),
    ).toEqual({
      canAccessApplication: true,
      canAccessAllPermissionFlags: false,
    });
  });

  it('follows the all apps default for an app without an entry', () => {
    expect(
      getRoleApplicationAccess({
        role: { canAccessAllApplications: true, roleApplications: [] },
        application: EXA,
      }),
    ).toEqual({
      canAccessApplication: true,
      canAccessAllPermissionFlags: true,
    });
    expect(
      getRoleApplicationAccess({
        role: { canAccessAllApplications: false, roleApplications: [] },
        application: EXA,
      }),
    ).toEqual({
      canAccessApplication: false,
      canAccessAllPermissionFlags: false,
    });
  });

  it("always lets the role use the workspace's own app", () => {
    expect(
      getRoleApplicationAccess({
        role: { canAccessAllApplications: false, roleApplications: [] },
        application: CUSTOM,
      }),
    ).toEqual({
      canAccessApplication: true,
      canAccessAllPermissionFlags: false,
    });
  });
});
