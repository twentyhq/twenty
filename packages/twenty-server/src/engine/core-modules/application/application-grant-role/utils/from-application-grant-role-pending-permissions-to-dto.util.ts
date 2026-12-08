import { isDefined } from 'twenty-shared/utils';

import { type ApplicationPendingPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-permissions.dto';
import { type ApplicationGrantRolePendingPermissions } from 'src/engine/core-modules/application/application-grant-role/types/application-grant-role-pending-permissions.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromApplicationGrantRolePendingPermissionsToDto = ({
  pendingPermissions: {
    recordsPermissions,
    settings,
    permissionFlagUniversalIdentifiers,
  },
  flatObjectMetadataMaps,
}: {
  pendingPermissions: ApplicationGrantRolePendingPermissions;
  flatObjectMetadataMaps: UniversalFlatEntityMaps<FlatObjectMetadata>;
}): ApplicationPendingPermissionsDTO => ({
  recordsPermissions: {
    allRecords: recordsPermissions.allRecords,
    objects: recordsPermissions.objects.flatMap((objectRecordsPermissions) => {
      const flatObjectMetadata =
        flatObjectMetadataMaps.byUniversalIdentifier[
          objectRecordsPermissions.objectUniversalIdentifier
        ];

      return isDefined(flatObjectMetadata)
        ? [
            {
              objectMetadataId: flatObjectMetadata.id,
              ...objectRecordsPermissions,
            },
          ]
        : [];
    }),
  },
  settings,
  permissionFlagUniversalIdentifiers,
});
