import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { type ApplicationPendingRecordsPermissions } from '~/generated-metadata/graphql';

export const APPLICATION_REQUESTED_RECORDS_PERMISSION_BY_OPERATION = {
  canReadObjectRecords: 'canReadAllRecords',
  canUpdateObjectRecords: 'canUpdateAllRecords',
  canSoftDeleteObjectRecords: 'canSoftDeleteAllRecords',
  canDestroyObjectRecords: 'canDestroyAllRecords',
} as const satisfies Record<
  SettingsRoleObjectPermissionKey,
  keyof ApplicationPendingRecordsPermissions
>;
