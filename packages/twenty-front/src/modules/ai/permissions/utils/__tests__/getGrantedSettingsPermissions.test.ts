import { getGrantedSettingsPermissions } from '@/ai/permissions/utils/getGrantedSettingsPermissions';
import { toSettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/utils/toSettingsRolePermissionsSettingPermission';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { IconLock } from 'twenty-ui/icon';
import { mockedPermissionFlags } from '~/testing/mock-data/permission-flags';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const settingsPermissions = mockedPermissionFlags.map((permissionFlag) =>
  toSettingsRolePermissionsSettingPermission({
    permissionFlag,
    getIcon: () => IconLock,
  }),
);

const getLabels = (canUpdateAllSettings: boolean) =>
  getGrantedSettingsPermissions({
    grants: {
      canUpdateAllSettings,
      permissionFlagUniversalIdentifiers: [
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['workflow.run'],
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['view.create'],
      ],
    },
    settingsPermissions,
  }).map(({ label }) => label);

describe('getGrantedSettingsPermissions', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));

  it('should list every held permission', () => {
    expect(getLabels(false)).toEqual(['workflow.run', 'view.create']);
  });

  it('should keep listing actions that all settings does not include', () => {
    expect(getLabels(true)).toEqual(['All settings', 'view.create']);
  });
});
