import { t } from '@lingui/core/macro';
import { type RolePermissionGrants } from 'twenty-shared/application';
import { type IconComponent, IconSettings } from 'twenty-ui/icon';

import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';

export const getGrantedSettingsPermissions = ({
  grants,
  settingsPermissions,
}: {
  grants: Pick<
    RolePermissionGrants,
    'canUpdateAllSettings' | 'permissionFlagUniversalIdentifiers'
  >;
  settingsPermissions: SettingsRolePermissionsSettingPermission[];
}): { id: string; label: string; Icon: IconComponent }[] => {
  const hasAllSettings = grants.canUpdateAllSettings === true;
  const grantedPermissions = settingsPermissions
    .filter(
      ({ universalIdentifier, permissionType }) =>
        !(hasAllSettings && permissionType === 'settings') &&
        grants.permissionFlagUniversalIdentifiers?.includes(
          universalIdentifier,
        ),
    )
    .map(({ universalIdentifier, label, Icon }) => ({
      id: universalIdentifier,
      label,
      Icon,
    }));

  return hasAllSettings
    ? [
        { id: 'all-settings', label: t`All settings`, Icon: IconSettings },
        ...grantedPermissions,
      ]
    : grantedPermissions;
};
