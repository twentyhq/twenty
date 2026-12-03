import { isDefined } from 'twenty-shared/utils';

import { type ApplicationPendingPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-permissions.dto';
import { type GrantRolePermissions } from 'src/engine/core-modules/application/application-grant-role/types/grant-role-permissions.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromApplicationGrantRolePendingPermissionsToDto = ({
  pendingPermissions: {
    role,
    objectPermissions,
    permissionFlagUniversalIdentifiers,
  },
  flatObjectMetadataMaps,
}: {
  pendingPermissions: GrantRolePermissions;
  flatObjectMetadataMaps: UniversalFlatEntityMaps<FlatObjectMetadata>;
}): ApplicationPendingPermissionsDTO => ({
  canUpdateAllSettings: role.canUpdateAllSettings,
  canAccessAllTools: role.canAccessAllTools,
  canAccessAllAgentChatChannels: role.canAccessAllAgentChatChannels,
  permissionFlagUniversalIdentifiers,
  recordsPermissions: {
    canReadAllRecords: role.canReadAllObjectRecords,
    canCreateAllRecords: role.canCreateAllObjectRecords,
    canUpdateAllRecords: role.canUpdateAllObjectRecords,
    canSoftDeleteAllRecords: role.canSoftDeleteAllObjectRecords,
    canDestroyAllRecords: role.canDestroyAllObjectRecords,
    objects: objectPermissions.flatMap((objectPermission) => {
      const flatObjectMetadata =
        flatObjectMetadataMaps.byUniversalIdentifier[
          objectPermission.objectMetadataUniversalIdentifier
        ];

      if (!isDefined(flatObjectMetadata)) {
        return [];
      }

      return [
        {
          objectMetadataId: flatObjectMetadata.id,
          objectUniversalIdentifier:
            objectPermission.objectMetadataUniversalIdentifier,
          canReadAllRecords: objectPermission.canReadObjectRecords ?? false,
          canCreateAllRecords: objectPermission.canCreateObjectRecords ?? false,
          canUpdateAllRecords: objectPermission.canUpdateObjectRecords ?? false,
          canSoftDeleteAllRecords:
            objectPermission.canSoftDeleteObjectRecords ?? false,
          canDestroyAllRecords:
            objectPermission.canDestroyObjectRecords ?? false,
        },
      ];
    }),
  },
});
