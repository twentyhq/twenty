import { type AllMetadataName } from 'twenty-shared/metadata';

import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';

// What the migration leaves once applied, so a side effect reads an entity created or changed along with the one it follows
export const applyPendingFlatEntityOperations = <
  TMetadataName extends AllMetadataName,
>({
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
