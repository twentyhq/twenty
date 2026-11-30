import {
  getFieldMetadataFormulaTree,
  isDefined,
  isFormulaFieldMetadata,
} from 'twenty-shared/utils';

import {
  type FormulaSourceUniversalFlatFieldMetadata,
  type FormulaSourceUniversalFlatObjectMetadata,
} from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-universal-flat-entity-maps.util';
import { setFormulaFieldTrees } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees.util';

// A formula reads stored formulas only, so one reading another formula of the batch compiles once that one has its tree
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
}): TUniversalFlatFieldMetadata[] => {
  const formulaUniversalFlatFieldMetadatas = universalFlatFieldMetadatas.filter(
    isFormulaFieldMetadata,
  );

  if (formulaUniversalFlatFieldMetadatas.length === 0) {
    return universalFlatFieldMetadatas;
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

  const compiledByUniversalIdentifier = new Map<
    string,
    TUniversalFlatFieldMetadata
  >();
  let uncompiledUniversalFlatFieldMetadatas =
    formulaUniversalFlatFieldMetadatas;

  while (uncompiledUniversalFlatFieldMetadatas.length > 0) {
    const stillUncompiledUniversalFlatFieldMetadatas: TUniversalFlatFieldMetadata[] =
      [];

    for (const universalFlatFieldMetadata of uncompiledUniversalFlatFieldMetadatas) {
      const compiledUniversalFlatFieldMetadata = setFormulaFieldTrees({
        universalFlatFieldMetadata,
        universalFlatObjectMetadataMaps: {
          byUniversalIdentifier: objectByUniversalIdentifier,
        },
        universalFlatFieldMetadataMaps: {
          byUniversalIdentifier: fieldByUniversalIdentifier,
        },
      });

      if (
        !isDefined(
          getFieldMetadataFormulaTree({
            formula: compiledUniversalFlatFieldMetadata.formula,
          }),
        )
      ) {
        stillUncompiledUniversalFlatFieldMetadatas.push(
          universalFlatFieldMetadata,
        );
        continue;
      }

      compiledByUniversalIdentifier.set(
        universalFlatFieldMetadata.universalIdentifier,
        compiledUniversalFlatFieldMetadata,
      );
      fieldByUniversalIdentifier[
        universalFlatFieldMetadata.universalIdentifier
      ] = compiledUniversalFlatFieldMetadata;
    }

    // What is left is invalid text, a cycle or a read of a live formula, for the validator to report
    if (
      stillUncompiledUniversalFlatFieldMetadatas.length ===
      uncompiledUniversalFlatFieldMetadatas.length
    ) {
      break;
    }

    uncompiledUniversalFlatFieldMetadatas =
      stillUncompiledUniversalFlatFieldMetadatas;
  }

  return universalFlatFieldMetadatas.map(
    (universalFlatFieldMetadata) =>
      compiledByUniversalIdentifier.get(
        universalFlatFieldMetadata.universalIdentifier,
      ) ?? universalFlatFieldMetadata,
  );
};
