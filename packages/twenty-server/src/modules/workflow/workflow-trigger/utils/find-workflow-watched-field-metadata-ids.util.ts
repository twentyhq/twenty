import { type TriggerDatabaseEventAction } from 'twenty-shared/application';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { computeDatabaseEventWatchedFieldName } from 'src/engine/core-modules/application/application-manifest/utils/compute-database-event-watched-field-name.util';
import { toDatabaseEventTriggerManifestField } from 'src/engine/core-modules/application/application-manifest/utils/to-database-event-trigger-manifest-field.util';
import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { type FlatObjectMetadata } from 'src/engine/metadata-modules/flat-object-metadata/types/flat-object-metadata.type';

export const findWorkflowWatchedFieldMetadataIds = ({
  action,
  watchedFieldNames,
  objectMetadataId,
  flatObjectMetadataMaps,
  flatFieldMetadataMaps,
}: {
  action: TriggerDatabaseEventAction | undefined;
  watchedFieldNames: string[] | undefined;
  objectMetadataId: string | undefined;
  flatObjectMetadataMaps: FlatEntityMaps<FlatObjectMetadata>;
  flatFieldMetadataMaps: FlatEntityMaps<FlatFieldMetadata>;
}): string[] | undefined => {
  const isReadingWatchedFields =
    !isDefined(action) || action === 'updated' || action === 'upserted';

  if (!isReadingWatchedFields || !isNonEmptyArray(watchedFieldNames)) {
    return undefined;
  }

  const flatObjectMetadata = findFlatEntityByIdInFlatEntityMaps({
    flatEntityId: objectMetadataId,
    flatEntityMaps: flatObjectMetadataMaps,
  });

  if (!isDefined(flatObjectMetadata)) {
    return [];
  }

  return flatObjectMetadata.fieldIds.filter((fieldId) => {
    const flatFieldMetadata = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: fieldId,
      flatEntityMaps: flatFieldMetadataMaps,
    });

    if (!isDefined(flatFieldMetadata)) {
      return false;
    }

    const watchedFieldName = computeDatabaseEventWatchedFieldName(
      toDatabaseEventTriggerManifestField(flatFieldMetadata),
    );

    return (
      isDefined(watchedFieldName) &&
      watchedFieldNames.includes(watchedFieldName)
    );
  });
};
