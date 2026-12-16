import { type ApprovedPermissions } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type ApplicationPendingPermissionsDTO } from 'src/engine/core-modules/application/application-grant-role/dtos/application-pending-permissions.dto';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';

export const fromApplicationGrantRolePendingPermissionsToDto = ({
  pendingPermissions: {
    recordsPermissions: { objects, ...allRecordsPermissions },
    ...otherPermissions
  },
  flatObjectMetadataMaps,
}: {
  pendingPermissions: ApprovedPermissions;
  flatObjectMetadataMaps: UniversalFlatEntityMaps<FlatObjectMetadata>;
}): ApplicationPendingPermissionsDTO => ({
  ...otherPermissions,
  canAccessAllInboxChannels: otherPermissions.canAccessAllAgentChatChannels,
  recordsPermissions: {
    ...allRecordsPermissions,
    objects: objects.flatMap((objectRecordsPermissions) => {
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
});
