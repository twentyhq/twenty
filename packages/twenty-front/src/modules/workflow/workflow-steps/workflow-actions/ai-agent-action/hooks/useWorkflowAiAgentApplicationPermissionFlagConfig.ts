import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { useQuery } from '@apollo/client/react';
import { PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { useIcons } from 'twenty-ui/icon/provider';
import { GetToolPermissionFlagsDocument } from '~/generated-metadata/graphql';

// App flag keys are only unique within their app, so the AI step picker keys them by universal identifier
export const useWorkflowAiAgentApplicationPermissionFlagConfig =
  (): SettingsRolePermissionsSettingPermission[] => {
    const { data } = useQuery(GetToolPermissionFlagsDocument);
    const { getIcon } = useIcons();

    return (data?.getToolPermissionFlags ?? [])
      .filter(
        (permissionFlag) =>
          !PERMISSION_FLAG_TYPE_BY_UNIVERSAL_IDENTIFIER.has(
            permissionFlag.universalIdentifier,
          ),
      )
      .map((permissionFlag) => ({
        key: permissionFlag.universalIdentifier,
        applicationId: permissionFlag.applicationId,
        name: permissionFlag.label,
        description: permissionFlag.description ?? '',
        Icon: getIcon(permissionFlag.icon, 'IconApps'),
        isToolPermission: true,
      }));
  };
