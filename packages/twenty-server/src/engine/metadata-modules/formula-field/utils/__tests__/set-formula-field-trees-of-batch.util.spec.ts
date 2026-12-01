import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import {
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
} from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';
import { setFormulaFieldTreesOfBatch } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees-of-batch.util';
import { setFormulaFieldTrees } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees.util';

const storedGadgetCount =
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier[
    'supplier-gadget-count-uid'
  ];

if (!isDefined(storedGadgetCount)) {
  throw new Error('Missing gadgetCount mock');
}

describe('setFormulaFieldTreesOfBatch', () => {
  it('should compile again a formula written as a tree that reads a formula of the batch listed after it', () => {
    const compiledDoubledCount = setFormulaFieldTrees({
      universalFlatFieldMetadata: getFlatFieldMetadataMock({
        universalIdentifier: 'supplier-doubled-count-uid',
        name: 'doubledCount',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: 'supplier-object',
        objectMetadataUniversalIdentifier: 'supplier-object-uid',
        formula: { expression: 'gadgetCount * 2 + count(gadgets)' },
      }),
      universalFlatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
      universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
    });
    const doubledCountWrittenAsTree = {
      ...compiledDoubledCount,
      formula: { tree: compiledDoubledCount.formula?.tree },
    };
    const gadgetCountWrittenAsText = {
      ...storedGadgetCount,
      formula: { expression: 'count(gadgets)' },
    };

    const [doubledCount] = setFormulaFieldTreesOfBatch({
      existingUniversalFlatFieldMetadataMaps:
        FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
      universalFlatFieldMetadatas: [
        doubledCountWrittenAsTree,
        gadgetCountWrittenAsText,
      ],
    });

    expect(doubledCount.formula).toEqual({
      tree: doubledCountWrittenAsTree.formula.tree,
      evaluation: 'STORED',
    });
  });
});
