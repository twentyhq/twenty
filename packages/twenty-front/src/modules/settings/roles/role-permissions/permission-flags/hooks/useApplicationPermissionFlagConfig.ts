import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { settingsPermissionFlagDefinitionsState } from '@/settings/roles/states/settingsPermissionFlagDefinitionsState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIcons } from 'twenty-ui/icon/provider';
import { PermissionFlagType } from '~/generated-metadata/graphql';

const TWENTY_PERMISSION_FLAG_KEYS = new Set<string>(
  Object.values(PermissionFlagType),
);

export const useApplicationPermissionFlagConfig =
  (): SettingsRolePermissionsSettingPermission[] => {
    const settingsPermissionFlagDefinitions = useAtomStateValue(
      settingsPermissionFlagDefinitionsState,
    );
    const { getIcon } = useIcons();

    return settingsPermissionFlagDefinitions
      .filter(
        (permissionFlag) =>
          !TWENTY_PERMISSION_FLAG_KEYS.has(permissionFlag.key),
      )
      .map((permissionFlag) => ({
        key: permissionFlag.key,
        applicationId: permissionFlag.applicationId,
        name: permissionFlag.label,
        description: permissionFlag.description ?? '',
        Icon: getIcon(permissionFlag.icon, 'IconApps'),
      }));
  };
