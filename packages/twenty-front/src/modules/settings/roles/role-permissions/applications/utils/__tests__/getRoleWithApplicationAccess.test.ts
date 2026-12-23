import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';

const EXA = {
  id: 'exa-id',
  universalIdentifier: 'exa',
  kind: 'installed' as const,
};
const LINKEDIN = {
  id: 'linkedin-id',
  universalIdentifier: 'linkedin',
  kind: 'installed' as const,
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
