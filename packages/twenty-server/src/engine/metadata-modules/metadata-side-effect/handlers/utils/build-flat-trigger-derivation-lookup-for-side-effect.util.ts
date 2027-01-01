import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type FlatTriggerDerivationLookup } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-derivation-lookup.type';
import { applyPendingFlatEntityOperations } from 'src/engine/metadata-modules/metadata-side-effect/handlers/utils/apply-pending-flat-entity-operations.util';
import { buildReservedSystemFlatFieldMetadatasForCustomObject } from 'src/engine/metadata-modules/object-metadata/utils/build-reserved-system-flat-field-metadatas-for-custom-object.util';

export const buildFlatTriggerDerivationLookupForSideEffect = ({
  relatedFlatEntityMaps: {
    flatObjectMetadataMaps,
    flatFieldMetadataMaps,
    flatEventMetadataMaps,
  },
  allFlatEntityOperationRecordByMetadataName,
}: {
  relatedFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatObjectMetadataMaps' | 'flatFieldMetadataMaps' | 'flatEventMetadataMaps'
  >;
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
}): FlatTriggerDerivationLookup => {
  // System fields of a new object (id, createdAt...) are only added once it is created
  const reservedFieldsOfNewObjects = Object.assign(
    {},
    ...Object.values(
      allFlatEntityOperationRecordByMetadataName.objectMetadata
        ?.flatEntityToCreate ?? {},
    )
      .filter(isDefined)
      .map((flatObjectMetadata) =>
        buildReservedSystemFlatFieldMetadatasForCustomObject({
          flatObjectMetadata,
        }),
      ),
  );

  return {
    objectMaps: [
      applyPendingFlatEntityOperations<'objectMetadata'>({
        existingByUniversalIdentifier:
          flatObjectMetadataMaps.byUniversalIdentifier,
        pendingOperations:
          allFlatEntityOperationRecordByMetadataName.objectMetadata,
      }),
    ],
    fieldMaps: [
      applyPendingFlatEntityOperations<'fieldMetadata'>({
        existingByUniversalIdentifier:
          flatFieldMetadataMaps.byUniversalIdentifier,
        pendingOperations:
          allFlatEntityOperationRecordByMetadataName.fieldMetadata,
      }),
      { byUniversalIdentifier: reservedFieldsOfNewObjects },
    ],
    eventMaps: [
      applyPendingFlatEntityOperations<'eventMetadata'>({
        existingByUniversalIdentifier:
          flatEventMetadataMaps.byUniversalIdentifier,
        pendingOperations:
          allFlatEntityOperationRecordByMetadataName.eventMetadata,
      }),
    ],
  };
};
