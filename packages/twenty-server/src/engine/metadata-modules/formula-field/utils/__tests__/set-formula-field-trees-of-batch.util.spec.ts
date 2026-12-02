import {
  type FieldMetadataFormula,
  FieldMetadataType,
} from 'twenty-shared/types';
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

const DOUBLED_COUNT_FORMULA = {
  expression: 'gadgetCount * 2 + count(gadgets)',
  evaluation: 'STORED',
} as const;
const doubledCountWrittenAsText = getFlatFieldMetadataMock({
  universalIdentifier: 'supplier-doubled-count-uid',
  name: 'doubledCount',
  type: FieldMetadataType.NUMBER,
  objectMetadataId: 'supplier-object',
  objectMetadataUniversalIdentifier: 'supplier-object-uid',
  formula: DOUBLED_COUNT_FORMULA,
});
const doubledCountTranspilationResult = setFormulaFieldTrees({
  universalFlatFieldMetadata: doubledCountWrittenAsText,
  universalFlatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
  universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
});

if (doubledCountTranspilationResult.status === 'fail') {
  throw new Error('doubledCount mock does not compile on its own');
}

const DOUBLED_COUNT_TREE = doubledCountTranspilationResult.result.formula?.tree;

const setBatchFormulaTrees = (
  gadgetCountFormula: Pick<FieldMetadataFormula, 'expression' | 'evaluation'>,
) =>
  setFormulaFieldTreesOfBatch({
    existingUniversalFlatFieldMetadataMaps:
      FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
    universalFlatFieldMetadatas: [
      doubledCountWrittenAsText,
      { ...storedGadgetCount, formula: gadgetCountFormula },
    ],
  })[0];

describe('setFormulaFieldTreesOfBatch', () => {
  it('should compile a formula reading a formula of the batch listed after it', () => {
    expect(
      setBatchFormulaTrees({
        expression: 'count(gadgets)',
        evaluation: 'STORED',
      }),
    ).toMatchObject({
      status: 'success',
      result: { formula: { tree: DOUBLED_COUNT_TREE, evaluation: 'STORED' } },
    });
  });

  it('should refuse a formula reading a formula of the batch computed on read', () => {
    expect(
      setBatchFormulaTrees({ expression: 'count(gadgets)' }),
    ).toMatchObject({
      status: 'fail',
      errors: [{ message: 'Invalid formula: Unknown field "gadgetCount"' }],
    });
  });
});
