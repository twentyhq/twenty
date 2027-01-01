import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';

const EXA = {
  id: 'exa-id',
  universalIdentifier: 'exa',
};

const EXA_ENTRY = {
  applicationUniversalIdentifier: 'exa',
  canAccessApplication: true,
  canAccessAllPermissionFlags: false,
};

describe('getRoleApplicationAccess', () => {
  it('reads the entry of an app that has one', () => {
    expect(
      getRoleApplicationAccess({
        role: {
          canAccessAllApplications: false,
          applicationPermissions: [EXA_ENTRY],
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
        role: { canAccessAllApplications: true, applicationPermissions: [] },
        application: EXA,
      }),
    ).toEqual({
      canAccessApplication: true,
      canAccessAllPermissionFlags: true,
    });
    expect(
      getRoleApplicationAccess({
        role: { canAccessAllApplications: false, applicationPermissions: [] },
        application: EXA,
      }),
    ).toEqual({
      canAccessApplication: false,
      canAccessAllPermissionFlags: false,
    });
  });
});
