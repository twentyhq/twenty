import { type PermissionSummaryRole } from '@/marketplace/types/PermissionSummaryRole';
import {
  type ApplicationPendingPermissions,
  ApplicationRecordsPermission,
  ApplicationSettingsPermission,
} from '~/generated-metadata/graphql';

const toRecordsPermissions = (
  recordsPermissions: ApplicationRecordsPermission[],
) => ({
  canReadAllRecords: recordsPermissions.includes(
    ApplicationRecordsPermission.CAN_READ_ALL_RECORDS,
  ),
  canCreateAllRecords: recordsPermissions.includes(
    ApplicationRecordsPermission.CAN_CREATE_ALL_RECORDS,
  ),
  canUpdateAllRecords: recordsPermissions.includes(
    ApplicationRecordsPermission.CAN_UPDATE_ALL_RECORDS,
  ),
  canSoftDeleteAllRecords: recordsPermissions.includes(
    ApplicationRecordsPermission.CAN_SOFT_DELETE_ALL_RECORDS,
  ),
  canDestroyAllRecords: recordsPermissions.includes(
    ApplicationRecordsPermission.CAN_DESTROY_ALL_RECORDS,
  ),
});

export const fromApplicationPendingPermissionsToPermissionSummaryRole = ({
  recordsPermissions,
  settings,
  permissionFlagUniversalIdentifiers,
}: Pick<
  ApplicationPendingPermissions,
  'recordsPermissions' | 'settings' | 'permissionFlagUniversalIdentifiers'
>): PermissionSummaryRole => ({
  recordsPermissions: {
    ...toRecordsPermissions(recordsPermissions.allRecords),
    objects: recordsPermissions.objects.map((objectRecordsPermissions) => ({
      objectUniversalIdentifier:
        objectRecordsPermissions.objectUniversalIdentifier,
      ...toRecordsPermissions(objectRecordsPermissions.recordsPermissions),
    })),
  },
  canUpdateAllSettings: settings.includes(
    ApplicationSettingsPermission.CAN_UPDATE_ALL_SETTINGS,
  ),
  canAccessAllTools: settings.includes(
    ApplicationSettingsPermission.CAN_ACCESS_ALL_TOOLS,
  ),
  canAccessAllAgentChatChannels: settings.includes(
    ApplicationSettingsPermission.CAN_ACCESS_ALL_AGENT_CHAT_CHANNELS,
  ),
  permissionFlagUniversalIdentifiers,
});
