import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { toSettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/utils/toSettingsRolePermissionsSettingPermission';
import { useQuery } from '@apollo/client/react';
import { useIcons } from 'twenty-ui/icon/provider';
import { GetPermissionFlagsDocument } from '~/generated-metadata/graphql';

export const useSettingsPermissionFlags =
  (): SettingsRolePermissionsSettingPermission[] => {
    const { data } = useQuery(GetPermissionFlagsDocument);
    const { getIcon } = useIcons();

    return (data?.getPermissionFlags ?? []).map((permissionFlag) =>
      toSettingsRolePermissionsSettingPermission({ permissionFlag, getIcon }),
    );
  };
