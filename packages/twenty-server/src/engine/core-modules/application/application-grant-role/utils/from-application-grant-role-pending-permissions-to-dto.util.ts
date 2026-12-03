import { isDefined } from 'twenty-shared/utils';

import { RECORDS_PERMISSION_ACTIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permission-actions.constant';
import { type ApplicationPendingPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-permissions.dto';
import { type RecordsPermissionAction } from 'src/engine/core-modules/application/application-grant-role/types/records-permission-action.type';
import { type RolePermissionsManifest } from 'src/engine/core-modules/application/application-grant-role/types/role-permissions-manifest.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromApplicationGrantRolePendingPermissionsToDto = ({
  pendingPermissions: { recordsPermissions, ...pendingPermissions },
  flatObjectMetadataMaps,
}: {
  pendingPermissions: RolePermissionsManifest;
  flatObjectMetadataMaps: UniversalFlatEntityMaps<FlatObjectMetadata>;
}): ApplicationPendingPermissionsDTO => ({
  canUpdateAllSettings: pendingPermissions.canUpdateAllSettings ?? false,
  canAccessAllTools: pendingPermissions.canAccessAllTools ?? false,
  canAccessAllAgentChatChannels:
    pendingPermissions.canAccessAllAgentChatChannels ?? false,
  permissionFlagUniversalIdentifiers:
    pendingPermissions.permissionFlagUniversalIdentifiers ?? [],
  recordsPermissions: {
    canReadAllRecords: recordsPermissions.canReadAllRecords ?? false,
    canCreateAllRecords: recordsPermissions.canCreateAllRecords ?? false,
    canUpdateAllRecords: recordsPermissions.canUpdateAllRecords ?? false,
    canSoftDeleteAllRecords:
      recordsPermissions.canSoftDeleteAllRecords ?? false,
    canDestroyAllRecords: recordsPermissions.canDestroyAllRecords ?? false,
    objects: (recordsPermissions.objects ?? []).flatMap((object) => {
      const flatObjectMetadata =
        flatObjectMetadataMaps.byUniversalIdentifier[
          object.objectUniversalIdentifier
        ];

      if (!isDefined(flatObjectMetadata)) {
        return [];
      }

      return [
        {
          objectMetadataId: flatObjectMetadata.id,
          objectUniversalIdentifier: object.objectUniversalIdentifier,
          ...(Object.fromEntries(
            RECORDS_PERMISSION_ACTIONS.map((action) => [
              action,
              object[action] ?? false,
            ]),
          ) as Record<RecordsPermissionAction, boolean>),
        },
      ];
    }),
  },
});
