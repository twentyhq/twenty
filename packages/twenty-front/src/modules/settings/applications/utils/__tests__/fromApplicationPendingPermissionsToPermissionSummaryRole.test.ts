import { fromApplicationPendingPermissionsToPermissionSummaryRole } from '@/settings/applications/utils/fromApplicationPendingPermissionsToPermissionSummaryRole';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import {
  ApplicationRecordsPermission,
  ApplicationSettingsPermission,
} from '~/generated-metadata/graphql';

describe('fromApplicationPendingPermissionsToPermissionSummaryRole', () => {
  it('turns each pending permission into the role summary it adds', () => {
    expect(
      fromApplicationPendingPermissionsToPermissionSummaryRole({
        recordsPermissions: {
          allRecords: [ApplicationRecordsPermission.CAN_READ_ALL_RECORDS],
          objects: [
            {
              objectMetadataId: '20202020-0000-4000-8000-000000000001',
              objectUniversalIdentifier:
                STANDARD_OBJECTS.company.universalIdentifier,
              recordsPermissions: [
                ApplicationRecordsPermission.CAN_UPDATE_ALL_RECORDS,
              ],
            },
          ],
        },
        settings: [ApplicationSettingsPermission.CAN_ACCESS_ALL_TOOLS],
        permissionFlagUniversalIdentifiers: ['workflows'],
      }),
    ).toEqual({
      recordsPermissions: {
        canReadAllRecords: true,
        canCreateAllRecords: false,
        canUpdateAllRecords: false,
        canSoftDeleteAllRecords: false,
        canDestroyAllRecords: false,
        objects: [
          {
            objectUniversalIdentifier:
              STANDARD_OBJECTS.company.universalIdentifier,
            canReadAllRecords: false,
            canCreateAllRecords: false,
            canUpdateAllRecords: true,
            canSoftDeleteAllRecords: false,
            canDestroyAllRecords: false,
          },
        ],
      },
      canUpdateAllSettings: false,
      canAccessAllTools: true,
      canAccessAllAgentChatChannels: false,
      permissionFlagUniversalIdentifiers: ['workflows'],
    });
  });
});
