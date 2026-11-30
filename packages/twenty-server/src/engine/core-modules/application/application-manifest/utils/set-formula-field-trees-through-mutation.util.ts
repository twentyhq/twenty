import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { setFormulaFieldTreesOfBatch } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees-of-batch.util';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

// A manifest is declarative, so a formula without an evaluation gets the default, as on creation
export const setFormulaFieldTreesThroughMutation = ({
  existingFlatFieldMetadataMaps,
  universalFlatFieldMetadataMapsToMutate,
}: {
  existingFlatFieldMetadataMaps: Pick<
    AllFlatEntityMaps['flatFieldMetadataMaps'],
    'byUniversalIdentifier'
  >;
  universalFlatFieldMetadataMapsToMutate: Pick<
    UniversalFlatEntityMaps<UniversalFlatFieldMetadata>,
    'byUniversalIdentifier'
  >;
}): void => {
  const universalFlatFieldMetadatas = setFormulaFieldTreesOfBatch({
    existingUniversalFlatFieldMetadataMaps: existingFlatFieldMetadataMaps,
    universalFlatFieldMetadatas: Object.values(
      universalFlatFieldMetadataMapsToMutate.byUniversalIdentifier,
    ).filter(isDefined),
  });

  for (const universalFlatFieldMetadata of universalFlatFieldMetadatas) {
    universalFlatFieldMetadataMapsToMutate.byUniversalIdentifier[
      universalFlatFieldMetadata.universalIdentifier
    ] = universalFlatFieldMetadata;
  }
};
