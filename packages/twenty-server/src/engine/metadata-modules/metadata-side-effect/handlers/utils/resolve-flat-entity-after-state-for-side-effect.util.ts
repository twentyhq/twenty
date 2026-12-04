import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityOperationRecord } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { type MetadataUniversalFlatEntity } from 'src/engine/metadata-modules/flat-entity/types/metadata-universal-flat-entity.type';

export const resolveFlatEntityAfterStateForSideEffect = <
  TMetadataName extends AllMetadataName,
>({
  universalIdentifier,
  flatEntityOperations,
  existingFlatEntity,
}: {
  universalIdentifier: string;
  flatEntityOperations: FlatEntityOperationRecord<TMetadataName> | undefined;
  existingFlatEntity: MetadataUniversalFlatEntity<TMetadataName> | undefined;
}): MetadataUniversalFlatEntity<TMetadataName> | undefined => {
  if (
    isDefined(flatEntityOperations?.flatEntityToDelete[universalIdentifier])
  ) {
    return undefined;
  }

  return (
    flatEntityOperations?.flatEntityToUpdate[universalIdentifier] ??
    flatEntityOperations?.flatEntityToCreate[universalIdentifier] ??
    existingFlatEntity
  );
};
