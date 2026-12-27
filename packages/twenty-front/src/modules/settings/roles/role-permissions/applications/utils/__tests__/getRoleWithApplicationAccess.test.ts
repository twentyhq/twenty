import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';
import { getRoleWithApplicationAccess } from '@/settings/roles/role-permissions/applications/utils/getRoleWithApplicationAccess';

const EXA = {
  id: 'exa-id',
  universalIdentifier: 'exa',
};
const LINKEDIN = {
  id: 'linkedin-id',
  universalIdentifier: 'linkedin',
};

const ROLE = {
  ...DEFAULT_SETTINGS_DRAFT_ROLE,
  canAccessAllApplications: true,
  applicationPermissions: [
    {
      applicationUniversalIdentifier: 'linkedin',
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
      }).applicationPermissions,
    ).toEqual([
      { ...ROLE.applicationPermissions[0], canAccessApplication: true },
    ]);
  });

  it('starts a new entry from what the app shows', () => {
    expect(
      getRoleWithApplicationAccess({
        role: ROLE,
        application: EXA,
        access: { canAccessAllPermissionFlags: false },
      }).applicationPermissions?.[1],
    ).toEqual(
      expect.objectContaining({
        applicationUniversalIdentifier: 'exa',
        canAccessApplication: true,
        canAccessAllPermissionFlags: false,
      }),
    );
  });
});
