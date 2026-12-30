import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';

// Left out of the migration, these fields would go through a foreign key cascade that keeps their workspace columns
export const addDependentFieldDeletionsOfOtherApplicationsToOperationRecord = ({
  allFlatEntityOperationRecordByMetadataName,
  flatFieldMetadataMaps,
  flatIndexMaps,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
} & Pick<
  AllFlatEntityMaps,
  'flatFieldMetadataMaps' | 'flatIndexMaps'
>): AllFlatEntityOperationRecordByMetadataName => {
  const objectsToDelete =
    allFlatEntityOperationRecordByMetadataName.objectMetadata
      ?.flatEntityToDelete ?? {};
  const fieldsToDelete =
    allFlatEntityOperationRecordByMetadataName.fieldMetadata
      ?.flatEntityToDelete ?? {};

  const isObjectToDelete = (universalIdentifier: string | null) =>
    isDefined(universalIdentifier) &&
    isDefined(objectsToDelete[universalIdentifier]);
  const isFieldToDelete = (universalIdentifier: string | null) =>
    isDefined(universalIdentifier) &&
    isDefined(fieldsToDelete[universalIdentifier]);

  // The side effect engine already deletes system fields along with their object
  const dependentFlatFieldMetadatas = Object.values(
    flatFieldMetadataMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(
      (flatFieldMetadata) =>
        !flatFieldMetadata.isSystemSideEffect &&
        !isFieldToDelete(flatFieldMetadata.universalIdentifier) &&
        (isObjectToDelete(
          flatFieldMetadata.objectMetadataUniversalIdentifier,
        ) ||
          isObjectToDelete(
            flatFieldMetadata.relationTargetObjectMetadataUniversalIdentifier,
          ) ||
          isFieldToDelete(
            flatFieldMetadata.relationTargetFieldMetadataUniversalIdentifier,
          )),
    );

  const dependentFieldUniversalIdentifiers = new Set(
    dependentFlatFieldMetadatas.map(
      ({ universalIdentifier }) => universalIdentifier,
    ),
  );

  const dependentFlatIndexMetadatas = Object.values(
    flatIndexMaps.byUniversalIdentifier,
  )
    .filter(isDefined)
    .filter(({ universalFlatIndexFieldMetadatas }) =>
      universalFlatIndexFieldMetadatas.some(
        ({ fieldMetadataUniversalIdentifier }) =>
          dependentFieldUniversalIdentifiers.has(
            fieldMetadataUniversalIdentifier,
          ),
      ),
    );

  return {
    ...allFlatEntityOperationRecordByMetadataName,
    fieldMetadata: {
      flatEntityToCreate: {},
      flatEntityToUpdate: {},
      ...allFlatEntityOperationRecordByMetadataName.fieldMetadata,
      flatEntityToDelete: {
        ...fieldsToDelete,
        ...Object.fromEntries(
          dependentFlatFieldMetadatas.map((flatFieldMetadata) => [
            flatFieldMetadata.universalIdentifier,
            flatFieldMetadata,
          ]),
        ),
      },
    },
    index: {
      flatEntityToCreate: {},
      flatEntityToUpdate: {},
      ...allFlatEntityOperationRecordByMetadataName.index,
      flatEntityToDelete: {
        ...allFlatEntityOperationRecordByMetadataName.index?.flatEntityToDelete,
        ...Object.fromEntries(
          dependentFlatIndexMetadatas.map((flatIndexMetadata) => [
            flatIndexMetadata.universalIdentifier,
            flatIndexMetadata,
          ]),
        ),
      },
    },
  };
};
