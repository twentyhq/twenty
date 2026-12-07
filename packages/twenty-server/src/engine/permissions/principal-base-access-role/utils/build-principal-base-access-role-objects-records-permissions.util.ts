import { type ObjectRecordsPermissionsManifest } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export const buildPrincipalBaseAccessRoleObjectsRecordsPermissions = ({
  objectUniversalIdentifiers,
  objectsRecordsPermissions,
  flatObjectMetadataMaps,
}: {
  objectUniversalIdentifiers: string[];
  objectsRecordsPermissions: ObjectRecordsPermissionsManifest[];
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
}): ObjectRecordsPermissionsManifest[] =>
  objectUniversalIdentifiers
    .filter((objectUniversalIdentifier) =>
      isDefined(
        flatObjectMetadataMaps.byUniversalIdentifier[objectUniversalIdentifier],
      ),
    )
    .map((objectUniversalIdentifier) => ({
      ...objectsRecordsPermissions.find(
        (objectRecordsPermissions) =>
          objectRecordsPermissions.objectUniversalIdentifier ===
          objectUniversalIdentifier,
      ),
      objectUniversalIdentifier,
      canReadAllRecords: false,
      canCreateAllRecords: false,
      canUpdateAllRecords: false,
      canSoftDeleteAllRecords: false,
      canDestroyAllRecords: false,
    }));
