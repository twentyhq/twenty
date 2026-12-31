import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataSideEffectOperationsByMetadataName } from 'src/engine/metadata-modules/metadata-side-effect/types/metadata-side-effect-operations-by-metadata-name.type';

export type DependentDeletion = {
  parentDeletionUniversalIdentifier: string;
  operations: MetadataSideEffectOperationsByMetadataName;
};

// Left out of the migration, these fields would go through a foreign key cascade that keeps their workspace columns
export const findDependentFieldAndIndexDeletions = ({
  allFlatEntityOperationRecordByMetadataName,
  flatFieldMetadataMaps,
  flatIndexMaps,
}: {
  allFlatEntityOperationRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName;
} & Partial<
  Pick<AllFlatEntityMaps, 'flatFieldMetadataMaps' | 'flatIndexMaps'>
>): DependentDeletion[] => {
  const {
    objectMetadata: objectOperations,
    fieldMetadata: fieldOperations,
    index: indexOperations,
  } = allFlatEntityOperationRecordByMetadataName;

  const deletedObjectUniversalIdentifiers = new Set(
    Object.keys(objectOperations?.flatEntityToDelete ?? {}),
  );
  const deletedFieldUniversalIdentifiers = new Set(
    Object.keys(fieldOperations?.flatEntityToDelete ?? {}),
  );

  if (
    deletedObjectUniversalIdentifiers.size === 0 &&
    deletedFieldUniversalIdentifiers.size === 0
  ) {
    return [];
  }

  const findDeletedParent = (
    deletedUniversalIdentifiers: ReadonlySet<string>,
    candidates: (string | null)[],
  ) =>
    candidates
      .filter(isDefined)
      .find((candidate) => deletedUniversalIdentifiers.has(candidate));

  const dependentDeletions: DependentDeletion[] = [];
  const allDeletedFieldUniversalIdentifiers = new Set(
    deletedFieldUniversalIdentifiers,
  );

  for (const flatFieldMetadata of Object.values(
    flatFieldMetadataMaps?.byUniversalIdentifier ?? {},
  )) {
    // The object and field deletion handlers already cascade system fields
    if (
      !isDefined(flatFieldMetadata) ||
      flatFieldMetadata.isSystemSideEffect ||
      deletedFieldUniversalIdentifiers.has(
        flatFieldMetadata.universalIdentifier,
      ) ||
      isDefined(
        fieldOperations?.flatEntityToUpdate[
          flatFieldMetadata.universalIdentifier
        ],
      )
    ) {
      continue;
    }

    const parentDeletionUniversalIdentifier =
      findDeletedParent(deletedObjectUniversalIdentifiers, [
        flatFieldMetadata.objectMetadataUniversalIdentifier,
        flatFieldMetadata.relationTargetObjectMetadataUniversalIdentifier,
      ]) ??
      findDeletedParent(deletedFieldUniversalIdentifiers, [
        flatFieldMetadata.relationTargetFieldMetadataUniversalIdentifier,
      ]);

    if (!isDefined(parentDeletionUniversalIdentifier)) {
      continue;
    }

    allDeletedFieldUniversalIdentifiers.add(
      flatFieldMetadata.universalIdentifier,
    );
    dependentDeletions.push({
      parentDeletionUniversalIdentifier,
      operations: {
        fieldMetadata: {
          flatEntityToDelete: {
            [flatFieldMetadata.universalIdentifier]: flatFieldMetadata,
          },
        },
      },
    });
  }

  for (const flatIndexMetadata of Object.values(
    flatIndexMaps?.byUniversalIdentifier ?? {},
  )) {
    if (
      !isDefined(flatIndexMetadata) ||
      isDefined(
        indexOperations?.flatEntityToDelete[
          flatIndexMetadata.universalIdentifier
        ],
      ) ||
      isDefined(
        indexOperations?.flatEntityToUpdate[
          flatIndexMetadata.universalIdentifier
        ],
      )
    ) {
      continue;
    }

    const parentDeletionUniversalIdentifier = findDeletedParent(
      allDeletedFieldUniversalIdentifiers,
      flatIndexMetadata.universalFlatIndexFieldMetadatas.map(
        ({ fieldMetadataUniversalIdentifier }) =>
          fieldMetadataUniversalIdentifier,
      ),
    );

    if (!isDefined(parentDeletionUniversalIdentifier)) {
      continue;
    }

    dependentDeletions.push({
      parentDeletionUniversalIdentifier,
      operations: {
        index: {
          flatEntityToDelete: {
            [flatIndexMetadata.universalIdentifier]: flatIndexMetadata,
          },
        },
      },
    });
  }

  return dependentDeletions;
};
