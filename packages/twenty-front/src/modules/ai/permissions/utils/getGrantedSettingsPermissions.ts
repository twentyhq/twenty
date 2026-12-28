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
  if (grants.canUpdateAllSettings === true) {
    return [{ id: 'all-settings', label: t`All settings`, Icon: IconSettings }];
  }

  return settingsPermissions
    .filter(({ universalIdentifier }) =>
      grants.permissionFlagUniversalIdentifiers?.includes(universalIdentifier),
    )
    .map(({ universalIdentifier, label, Icon }) => ({
      id: universalIdentifier,
      label,
      Icon,
    }));
};
