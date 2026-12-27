import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';
import { type FlatTriggerDerivationLookup } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger-derivation-lookup.type';
import { buildReservedSystemFlatFieldMetadatasForCustomObject } from 'src/engine/metadata-modules/object-metadata/utils/build-reserved-system-flat-field-metadatas-for-custom-object.util';

type LookupMetadataName = 'objectMetadata' | 'fieldMetadata' | 'eventMetadata';

// What the migration leaves once applied, so a trigger resolves an object created or renamed along with its target
const applyPendingOperations = <TMetadataName extends LookupMetadataName>({
  existingByUniversalIdentifier,
  pendingOperations,
}: {
  existingByUniversalIdentifier: Partial<
    Record<string, MetadataUniversalFlatEntity<TMetadataName>>
  >;
  pendingOperations: AllFlatEntityOperationRecordByMetadataName[TMetadataName];
}): {
  byUniversalIdentifier: Partial<
    Record<string, MetadataUniversalFlatEntity<TMetadataName>>
  >;
} => {
  const deletedUniversalIdentifiers = new Set(
    Object.keys(pendingOperations?.flatEntityToDelete ?? {}),
  );

  return {
    byUniversalIdentifier: Object.fromEntries(
      Object.entries({
        ...existingByUniversalIdentifier,
        ...pendingOperations?.flatEntityToCreate,
        ...pendingOperations?.flatEntityToUpdate,
      }).filter(
        ([universalIdentifier]) =>
          !deletedUniversalIdentifiers.has(universalIdentifier),
      ),
    ),
  };
};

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
      applyPendingOperations<'objectMetadata'>({
        existingByUniversalIdentifier:
          flatObjectMetadataMaps.byUniversalIdentifier,
        pendingOperations:
          allFlatEntityOperationRecordByMetadataName.objectMetadata,
      }),
    ],
    fieldMaps: [
      applyPendingOperations<'fieldMetadata'>({
        existingByUniversalIdentifier:
          flatFieldMetadataMaps.byUniversalIdentifier,
        pendingOperations:
          allFlatEntityOperationRecordByMetadataName.fieldMetadata,
      }),
      { byUniversalIdentifier: reservedFieldsOfNewObjects },
    ],
    eventMaps: [
      applyPendingOperations<'eventMetadata'>({
        existingByUniversalIdentifier:
          flatEventMetadataMaps.byUniversalIdentifier,
        pendingOperations:
          allFlatEntityOperationRecordByMetadataName.eventMetadata,
      }),
    ],
  };
};
