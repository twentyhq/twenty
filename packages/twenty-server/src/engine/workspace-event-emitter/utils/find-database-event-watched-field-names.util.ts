import { isDefined } from 'twenty-shared/utils';

import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';
import { toDatabaseEventTriggerManifestField } from 'src/engine/core-modules/application/application-manifest/utils/to-database-event-trigger-manifest-field.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';

// Undefined when a watched field is gone, is not on the object or never shows in an update: such a trigger matches nothing
export const findDatabaseEventWatchedFieldNames = ({
  watchedFieldMetadataIds,
  objectMetadataId,
  flatFieldMetadataMaps,
}: {
  watchedFieldMetadataIds: string[];
  objectMetadataId: string;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): string[] | undefined => {
  const watchedFieldNames = watchedFieldMetadataIds.map((fieldMetadataId) => {
    const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldMetadataId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    return flatFieldMetadata?.objectMetadataId === objectMetadataId
      ? computeDatabaseEventWatchedFieldName(
          toDatabaseEventTriggerManifestField(flatFieldMetadata),
        )
      : undefined;
  });

  return watchedFieldNames.every(isDefined) ? watchedFieldNames : undefined;
};
