import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';

export const getAiPermissionsRecordAccessItemId = ({
  objectMetadataId,
  operation,
}: {
  objectMetadataId?: string;
  operation: SettingsRoleObjectPermissionKey;
}) => `${objectMetadataId ?? 'all-records'}-${operation}`;
