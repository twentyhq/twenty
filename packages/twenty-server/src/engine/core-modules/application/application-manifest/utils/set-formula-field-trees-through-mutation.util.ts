import { isDefined } from 'twenty-shared/utils';

import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { throwOnFieldInputTranspilationsError } from 'src/engine/metadata-modules/flat-field-metadata/utils/throw-on-field-input-transpilations-error.util';
import { setFormulaFieldTreesOfBatch } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees-of-batch.util';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';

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
  const formulaTranspilationResults = setFormulaFieldTreesOfBatch({
    existingUniversalFlatFieldMetadataMaps: existingFlatFieldMetadataMaps,
    universalFlatFieldMetadatas: Object.values(
      universalFlatFieldMetadataMapsToMutate.byUniversalIdentifier,
    ).filter(isDefined),
  });

  throwOnFieldInputTranspilationsError(
    formulaTranspilationResults,
    'Validation errors occurred while syncing application manifest metadata',
  );

  for (const {
    result: universalFlatFieldMetadata,
  } of formulaTranspilationResults) {
    universalFlatFieldMetadataMapsToMutate.byUniversalIdentifier[
      universalFlatFieldMetadata.universalIdentifier
    ] = universalFlatFieldMetadata;
  }
};
