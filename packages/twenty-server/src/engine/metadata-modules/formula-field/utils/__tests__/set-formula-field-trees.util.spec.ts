import { FieldMetadataType } from 'twenty-shared/types';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import {
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
} from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';
import { setFormulaFieldTrees } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees.util';

const toFormulaOrErrorMessages = (
  formulaTranspilationResult: ReturnType<typeof setFormulaFieldTrees>,
) =>
  formulaTranspilationResult.status === 'success'
    ? formulaTranspilationResult.result.formula
    : formulaTranspilationResult.errors.map(({ message }) => message);

const setGadgetFormulaTrees = (formula: Record<string, unknown> | null) =>
  toFormulaOrErrorMessages(
    setFormulaFieldTrees({
      universalFlatFieldMetadata: getFlatFieldMetadataMock({
        universalIdentifier: 'gadget-margin-uid',
        name: 'margin',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: 'gadget-object',
        objectMetadataUniversalIdentifier: 'gadget-object-uid',
        formula,
      }),
      universalFlatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
      universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
    }),
  );

describe('setFormulaFieldTrees', () => {
  it('should store the formula as a tree reading fields by identifier, dropping what was sent alongside', () => {
    expect(
      setGadgetFormulaTrees({
        expression: 'price * supplier.revenue.amountMicros',
        bindings: { price: 'forged-uid' },
      }),
    ).toEqual({
      tree: {
        type: 'ARITHMETIC',
        operator: 'MULTIPLY',
        left: { type: 'FIELD', fieldUniversalIdentifier: 'gadget-price-uid' },
        right: {
          type: 'FIELD',
          relationFieldUniversalIdentifier: 'gadget-supplier-uid',
          fieldUniversalIdentifier: 'supplier-revenue-uid',
          subFieldName: 'amountMicros',
        },
      },
    });
  });

  it('should report why a formula does not compile', () => {
    expect(setGadgetFormulaTrees({ expression: 'missing * 2' })).toEqual([
      'Invalid formula: Unknown field "missing"',
    ]);
  });

  it('should refuse an unchanged formula that does not compile, as the validator did before', () => {
    const formula = { expression: 'missing * 2' };

    expect(
      toFormulaOrErrorMessages(
        setFormulaFieldTrees({
          universalFlatFieldMetadata: getFlatFieldMetadataMock({
            universalIdentifier: 'gadget-margin-uid',
            name: 'margin',
            label: 'Renamed margin',
            type: FieldMetadataType.NUMBER,
            objectMetadataId: 'gadget-object',
            objectMetadataUniversalIdentifier: 'gadget-object-uid',
            formula,
          }),
          universalFlatObjectMetadataMaps:
            FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
          universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
          existingFormula: formula,
        }),
      ),
    ).toEqual(['Invalid formula: Unknown field "missing"']);
  });

  it('should keep stored trees when no text is written', () => {
    const formula = {
      tree: { type: 'FIELD', fieldUniversalIdentifier: 'gadget-price-uid' },
    };

    expect(setGadgetFormulaTrees(formula)).toEqual(formula);
  });

  it('should store a formula that aggregates related records when it is stored', () => {
    expect(
      toFormulaOrErrorMessages(
        setFormulaFieldTrees({
          universalFlatFieldMetadata: getFlatFieldMetadataMock({
            universalIdentifier: 'supplier-average-price-uid',
            name: 'averagePrice',
            type: FieldMetadataType.NUMBER,
            objectMetadataId: 'supplier-object',
            objectMetadataUniversalIdentifier: 'supplier-object-uid',
            formula: { expression: 'avg(gadgets.price)', evaluation: 'STORED' },
          }),
          universalFlatObjectMetadataMaps:
            FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
          universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
        }),
      ),
    ).toEqual({
      tree: {
        type: 'FUNCTION_CALL',
        functionName: 'avg',
        arguments: [
          {
            type: 'FIELD',
            relationFieldUniversalIdentifier: 'supplier-gadgets-uid',
            fieldUniversalIdentifier: 'gadget-price-uid',
          },
        ],
      },
      evaluation: 'STORED',
    });
  });

  it('should refuse an aggregate whose evaluation is left out, as it is computed on read', () => {
    expect(
      toFormulaOrErrorMessages(
        setFormulaFieldTrees({
          universalFlatFieldMetadata: getFlatFieldMetadataMock({
            universalIdentifier: 'supplier-average-price-uid',
            name: 'averagePrice',
            type: FieldMetadataType.NUMBER,
            objectMetadataId: 'supplier-object',
            objectMetadataUniversalIdentifier: 'supplier-object-uid',
            formula: { expression: 'avg(gadgets.price)' },
          }),
          universalFlatObjectMetadataMaps:
            FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
          universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
        }),
      ),
    ).toEqual([
      'Invalid formula: A formula that aggregates related records must be stored, as it is too costly to compute on every read',
    ]);
  });

  it('should compile a formula sent as a tree like its text', () => {
    const tree = {
      type: 'FUNCTION_CALL',
      functionName: 'avg',
      arguments: [
        {
          type: 'FIELD',
          relationFieldUniversalIdentifier: 'supplier-gadgets-uid',
          fieldUniversalIdentifier: 'gadget-price-uid',
        },
      ],
    };

    expect(
      toFormulaOrErrorMessages(
        setFormulaFieldTrees({
          universalFlatFieldMetadata: getFlatFieldMetadataMock({
            universalIdentifier: 'supplier-average-price-uid',
            name: 'averagePrice',
            type: FieldMetadataType.NUMBER,
            objectMetadataId: 'supplier-object',
            objectMetadataUniversalIdentifier: 'supplier-object-uid',
            formula: { tree, evaluation: 'STORED' },
          }),
          universalFlatObjectMetadataMaps:
            FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
          universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
        }),
      ),
    ).toEqual({ tree, evaluation: 'STORED' });
  });

  it('should compile a stored formula, and refuse a query-time aggregate', () => {
    expect(
      setGadgetFormulaTrees({ expression: 'price', evaluation: 'STORED' }),
    ).toMatchObject({ evaluation: 'STORED' });
    expect(
      toFormulaOrErrorMessages(
        setFormulaFieldTrees({
          universalFlatFieldMetadata: getFlatFieldMetadataMock({
            universalIdentifier: 'supplier-average-price-uid',
            name: 'averagePrice',
            type: FieldMetadataType.NUMBER,
            objectMetadataId: 'supplier-object',
            objectMetadataUniversalIdentifier: 'supplier-object-uid',
            formula: {
              expression: 'avg(gadgets.price)',
              evaluation: 'QUERY_TIME',
            },
          }),
          universalFlatObjectMetadataMaps:
            FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
          universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
        }),
      ),
    ).toEqual([
      'Invalid formula: A formula that aggregates related records must be stored, as it is too costly to compute on every read',
    ]);
  });

  it('should keep a stored formula stored when its new expression leaves the evaluation out', () => {
    expect(
      toFormulaOrErrorMessages(
        setFormulaFieldTrees({
          universalFlatFieldMetadata: getFlatFieldMetadataMock({
            universalIdentifier: 'supplier-gadget-count-uid',
            name: 'gadgetCount',
            type: FieldMetadataType.NUMBER,
            objectMetadataId: 'supplier-object',
            objectMetadataUniversalIdentifier: 'supplier-object-uid',
            formula: { expression: '5' },
          }),
          universalFlatObjectMetadataMaps:
            FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
          universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
          existingFormula:
            FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier[
              'supplier-gadget-count-uid'
            ]?.formula,
        }),
      ),
    ).toEqual({
      tree: { type: 'LITERAL', value: 5 },
      evaluation: 'STORED',
    });
  });

  it('should compute a new formula on read when its evaluation is left out', () => {
    expect(
      toFormulaOrErrorMessages(
        setFormulaFieldTrees({
          universalFlatFieldMetadata: getFlatFieldMetadataMock({
            universalIdentifier: 'supplier-gadget-count-uid',
            name: 'gadgetCount',
            type: FieldMetadataType.NUMBER,
            objectMetadataId: 'supplier-object',
            objectMetadataUniversalIdentifier: 'supplier-object-uid',
            formula: { expression: '5' },
          }),
          universalFlatObjectMetadataMaps:
            FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
          universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
        }),
      ),
    ).toEqual({ tree: { type: 'LITERAL', value: 5 } });
  });

  it.each([
    {
      reason: 'compute on read a new formula, even one reading its own record',
      expression: 'price * 2',
      existingFormula: undefined,
      formula: { tree: expect.any(Object) },
    },
    {
      reason: 'keep a formula computed on save as it is',
      expression: 'price * 2',
      existingFormula: {
        tree: { type: 'FIELD', fieldUniversalIdentifier: 'gadget-price-uid' },
        evaluation: 'WRITE_TIME',
      } as const,
      formula: { tree: expect.any(Object), evaluation: 'WRITE_TIME' },
    },
    {
      reason: 'keep a background formula in the background',
      expression: 'price * 2',
      existingFormula: {
        tree: { type: 'FIELD', fieldUniversalIdentifier: 'gadget-price-uid' },
        evaluation: 'STORED',
      } as const,
      formula: { tree: expect.any(Object), evaluation: 'STORED' },
    },
    {
      reason:
        'keep computing on save a formula that now reads a related record, and refuse it',
      expression: 'price * supplier.revenue.amountMicros',
      existingFormula: {
        tree: { type: 'FIELD', fieldUniversalIdentifier: 'gadget-price-uid' },
        evaluation: 'WRITE_TIME',
      } as const,
      formula: [
        'Invalid formula: A formula computed on save reads only its own record, and "supplier" is a relation. Compute it in the background instead.',
      ],
    },
  ])(
    'should $reason when the evaluation is left out',
    ({ expression, existingFormula, formula }) => {
      expect(
        toFormulaOrErrorMessages(
          setFormulaFieldTrees({
            universalFlatFieldMetadata: getFlatFieldMetadataMock({
              universalIdentifier: 'gadget-margin-uid',
              name: 'margin',
              type: FieldMetadataType.NUMBER,
              objectMetadataId: 'gadget-object',
              objectMetadataUniversalIdentifier: 'gadget-object-uid',
              formula: { expression },
            }),
            universalFlatObjectMetadataMaps:
              FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
            universalFlatFieldMetadataMaps:
              FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
            existingFormula,
          }),
        ),
      ).toEqual(formula);
    },
  );

  it('should leave a field without formula untouched', () => {
    expect(setGadgetFormulaTrees(null)).toBeNull();
  });
});
