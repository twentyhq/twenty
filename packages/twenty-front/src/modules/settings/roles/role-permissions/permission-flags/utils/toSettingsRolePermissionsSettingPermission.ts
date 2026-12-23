import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { type useIcons } from 'twenty-ui/icon/provider';
import { type GetPermissionFlagsQuery } from '~/generated-metadata/graphql';

export const toSettingsRolePermissionsSettingPermission = ({
  permissionFlag,
  getIcon,
}: {
  permissionFlag: GetPermissionFlagsQuery['getPermissionFlags'][number];
  getIcon: ReturnType<typeof useIcons>['getIcon'];
}): SettingsRolePermissionsSettingPermission => ({
  universalIdentifier: permissionFlag.universalIdentifier,
  applicationId: permissionFlag.applicationId,
  permissionType: permissionFlag.permissionType,
  label: permissionFlag.label,
  description: permissionFlag.description ?? '',
  Icon: getIcon(permissionFlag.icon, 'IconApps'),
  isRelevantForUsers: permissionFlag.isRelevantForUsers,
  isRelevantForAgents: permissionFlag.isRelevantForAgents,
  isRelevantForApiKeys: permissionFlag.isRelevantForApiKeys,
});
