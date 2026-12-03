import { isDefined, isFormulaFieldMetadata } from 'twenty-shared/utils';

import { type FieldInputTranspilationResult } from 'src/engine/metadata-modules/flat-field-metadata/types/field-input-transpilation-result.type';
import {
  type FormulaSourceUniversalFlatFieldMetadata,
  type FormulaSourceUniversalFlatObjectMetadata,
} from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-universal-flat-entity-maps.util';
import { setFormulaFieldTrees } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees.util';

// Each formula compiles once, reading the fields of the batch and of the workspace whatever their order
export const setFormulaFieldTreesOfBatch = <
  TUniversalFlatFieldMetadata extends FormulaSourceUniversalFlatFieldMetadata,
>({
  existingUniversalFlatFieldMetadataMaps,
  universalFlatFieldMetadatas,
}: {
  existingUniversalFlatFieldMetadataMaps: {
    byUniversalIdentifier: Partial<
      Record<string, FormulaSourceUniversalFlatFieldMetadata>
    >;
  };
  universalFlatFieldMetadatas: TUniversalFlatFieldMetadata[];
}): FieldInputTranspilationResult<TUniversalFlatFieldMetadata>[] => {
  const toSuccess = (
    universalFlatFieldMetadata: TUniversalFlatFieldMetadata,
  ): FieldInputTranspilationResult<TUniversalFlatFieldMetadata> => ({
    status: 'success',
    result: universalFlatFieldMetadata,
  });

  if (!universalFlatFieldMetadatas.some(isFormulaFieldMetadata)) {
    return universalFlatFieldMetadatas.map(toSuccess);
  }

  const fieldByUniversalIdentifier: Partial<
    Record<string, FormulaSourceUniversalFlatFieldMetadata>
  > = {
    ...existingUniversalFlatFieldMetadataMaps.byUniversalIdentifier,
    ...Object.fromEntries(
      universalFlatFieldMetadatas.map((universalFlatFieldMetadata) => [
        universalFlatFieldMetadata.universalIdentifier,
        universalFlatFieldMetadata,
      ]),
    ),
  };
  const objectByUniversalIdentifier: Partial<
    Record<string, FormulaSourceUniversalFlatObjectMetadata>
  > = {};

  for (const field of Object.values(fieldByUniversalIdentifier)) {
    if (!isDefined(field)) {
      continue;
    }

    const object = (objectByUniversalIdentifier[
      field.objectMetadataUniversalIdentifier
    ] ??= {
      universalIdentifier: field.objectMetadataUniversalIdentifier,
      fieldUniversalIdentifiers: [],
    });

    object.fieldUniversalIdentifiers.push(field.universalIdentifier);
  }

  return universalFlatFieldMetadatas.map((universalFlatFieldMetadata) =>
    isFormulaFieldMetadata(universalFlatFieldMetadata)
      ? setFormulaFieldTrees({
          universalFlatFieldMetadata,
          universalFlatObjectMetadataMaps: {
            byUniversalIdentifier: objectByUniversalIdentifier,
          },
          universalFlatFieldMetadataMaps: {
            byUniversalIdentifier: fieldByUniversalIdentifier,
          },
        })
      : toSuccess(universalFlatFieldMetadata),
  );
};
