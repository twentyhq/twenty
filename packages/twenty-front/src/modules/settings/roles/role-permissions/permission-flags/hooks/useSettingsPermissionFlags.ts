import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { useQuery } from '@apollo/client/react';
import { useIcons } from 'twenty-ui/icon/provider';
import { GetPermissionFlagsDocument } from '~/generated-metadata/graphql';

export const useSettingsPermissionFlags =
  (): SettingsRolePermissionsSettingPermission[] => {
    const { data } = useQuery(GetPermissionFlagsDocument);
    const { getIcon } = useIcons();

    return (data?.getPermissionFlags ?? []).map((permissionFlag) => ({
      universalIdentifier: permissionFlag.universalIdentifier,
      applicationId: permissionFlag.applicationId,
      permissionType: permissionFlag.permissionType,
      label: permissionFlag.label,
      description: permissionFlag.description ?? '',
      Icon: getIcon(permissionFlag.icon, 'IconApps'),
      isRelevantForUsers: permissionFlag.isRelevantForUsers,
      isRelevantForAgents: permissionFlag.isRelevantForAgents,
      isRelevantForApiKeys: permissionFlag.isRelevantForApiKeys,
    }));
  };
