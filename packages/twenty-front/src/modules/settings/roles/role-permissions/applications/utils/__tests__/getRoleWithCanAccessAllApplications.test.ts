import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleApplicationAccess';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';
import { getRoleWithCanAccessAllApplications } from '@/settings/roles/role-permissions/applications/utils/getRoleWithCanAccessAllApplications';

const EXA = { id: 'exa-id', name: 'Exa', isWorkspaceCustomApplication: false };
const LINKEDIN = {
  id: 'linkedin-id',
  name: 'LinkedIn',
  isWorkspaceCustomApplication: false,
};

const ROLE = {
  ...DEFAULT_SETTINGS_DRAFT_ROLE,
  id: 'role-id',
  canAccessAllApplications: true,
  roleApplications: [
    {
      id: 'linkedin-entry-id',
      roleId: 'role-id',
      authorizedApplicationId: 'linkedin-id',
      canAccessApplication: false,
      canAccessAllPermissionFlags: false,
    },
  ],
};

describe('getRoleWithCanAccessAllApplications', () => {
  it('keeps every installed app as it was, so only apps installed later change', () => {
    const role = getRoleWithCanAccessAllApplications({
      role: ROLE,
      applications: [EXA, LINKEDIN],
      canAccessAllApplications: false,
    });

    expect(role.canAccessAllApplications).toBe(false);
    expect(getRoleApplicationAccess({ role, application: EXA })).toEqual({
      canAccessApplication: true,
      canAccessAllPermissionFlags: true,
    });
    expect(role.roleApplications).toEqual([
      ROLE.roleApplications[0],
      expect.objectContaining({
        roleId: 'role-id',
        authorizedApplicationId: 'exa-id',
        canAccessApplication: true,
        canAccessAllPermissionFlags: true,
      }),
    ]);
  });
});

describe('getRoleWithApplicationAccess', () => {
  it('updates the entry of an app in place', () => {
    expect(
      getRoleWithApplicationAccess({
        role: ROLE,
        application: LINKEDIN,
        access: { canAccessApplication: true },
      }).roleApplications,
    ).toEqual([{ ...ROLE.roleApplications[0], canAccessApplication: true }]);
  });

  it('starts a new entry from what the app shows', () => {
    expect(
      getRoleWithApplicationAccess({
        role: ROLE,
        application: EXA,
        access: { canAccessAllPermissionFlags: false },
      }).roleApplications[1],
    ).toEqual(
      expect.objectContaining({
        authorizedApplicationId: 'exa-id',
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      }),
    );
  });
});
