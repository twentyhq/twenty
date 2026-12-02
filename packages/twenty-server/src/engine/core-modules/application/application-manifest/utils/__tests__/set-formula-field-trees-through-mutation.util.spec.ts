import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { setFormulaFieldTreesThroughMutation } from 'src/engine/core-modules/application/application-manifest/utils/set-formula-field-trees-through-mutation.util';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK } from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';

const buildManifestField = ({
  name,
  expression,
  evaluation,
  objectMetadataUniversalIdentifier = 'gadget-object-uid',
}: {
  name: string;
  expression?: string;
  evaluation?: FieldMetadataFormulaEvaluation;
  objectMetadataUniversalIdentifier?: string;
}) =>
  getFlatFieldMetadataMock({
    universalIdentifier: `manifest-${name}-uid`,
    name,
    type: FieldMetadataType.NUMBER,
    objectMetadataId: objectMetadataUniversalIdentifier,
    objectMetadataUniversalIdentifier,
    formula: isDefined(expression)
      ? { expression, ...(isDefined(evaluation) ? { evaluation } : {}) }
      : null,
  });

const buildManifestSupplierField = (
  field: Omit<
    Parameters<typeof buildManifestField>[0],
    'objectMetadataUniversalIdentifier'
  >,
) =>
  buildManifestField({
    ...field,
    objectMetadataUniversalIdentifier: 'supplier-object-uid',
  });

const setTreesOf = (manifestFields: FlatFieldMetadata[]) => {
  const universalFlatFieldMetadataMapsToMutate = {
    byUniversalIdentifier: Object.fromEntries(
      manifestFields.map((field) => [field.universalIdentifier, field]),
    ),
  };

  setFormulaFieldTreesThroughMutation({
    existingFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
    universalFlatFieldMetadataMapsToMutate,
  });

  return universalFlatFieldMetadataMapsToMutate.byUniversalIdentifier;
};

describe('setFormulaFieldTreesThroughMutation', () => {
  it('should build the tree of a manifest formula from workspace fields and fields of the same manifest', () => {
    const discount = buildManifestField({ name: 'discount' });
    const netPrice = buildManifestField({
      name: 'netPrice',
      expression: 'price - discount',
    });

    expect(setTreesOf([discount, netPrice])).toMatchObject({
      [discount.universalIdentifier]: { formula: null },
      [netPrice.universalIdentifier]: {
        formula: {
          tree: {
            type: 'ARITHMETIC',
            operator: 'SUBTRACT',
            left: {
              type: 'FIELD',
              fieldUniversalIdentifier: 'gadget-price-uid',
            },
            right: {
              type: 'FIELD',
              fieldUniversalIdentifier: discount.universalIdentifier,
            },
          },
        },
      },
    });
  });

  it.each([
    { order: 'before the formula it reads', isReadingFormulaFirst: true },
    { order: 'after the formula it reads', isReadingFormulaFirst: false },
  ])(
    'should store a manifest formula reading another stored formula of the manifest, listed $order',
    ({ isReadingFormulaFirst }) => {
      const ownCount = buildManifestSupplierField({
        name: 'ownCount',
        expression: 'count(gadgets)',
        evaluation: 'STORED',
      });
      const rollupCount = buildManifestSupplierField({
        name: 'rollupCount',
        expression: 'ownCount + coalesce(sum(gadgets.quantity), 0)',
        evaluation: 'STORED',
      });

      expect(
        setTreesOf(
          isReadingFormulaFirst
            ? [rollupCount, ownCount]
            : [ownCount, rollupCount],
        ),
      ).toMatchObject({
        [ownCount.universalIdentifier]: {
          formula: { tree: expect.any(Object), evaluation: 'STORED' },
        },
        [rollupCount.universalIdentifier]: {
          formula: {
            tree: {
              type: 'ARITHMETIC',
              operator: 'ADD',
              left: {
                type: 'FIELD',
                fieldUniversalIdentifier: ownCount.universalIdentifier,
              },
            },
            evaluation: 'STORED',
          },
        },
      });
    },
  );

  it('should store a chain of three manifest formulas listed from the last one read', () => {
    const doubledCount = buildManifestSupplierField({
      name: 'doubledCount',
      expression: 'rollupCount * 2 + count(gadgets)',
      evaluation: 'STORED',
    });
    const rollupCount = buildManifestSupplierField({
      name: 'rollupCount',
      expression: 'ownCount + count(gadgets)',
      evaluation: 'STORED',
    });
    const ownCount = buildManifestSupplierField({
      name: 'ownCount',
      expression: 'count(gadgets)',
      evaluation: 'STORED',
    });

    const formulas = Object.values(
      setTreesOf([doubledCount, rollupCount, ownCount]),
    ).map((field) => field.formula);

    expect(formulas).toEqual([
      expect.objectContaining({ evaluation: 'STORED' }),
      expect.objectContaining({ evaluation: 'STORED' }),
      expect.objectContaining({ evaluation: 'STORED' }),
    ]);
  });

  it('should override a workspace formula with the manifest copy of the same field', () => {
    const gadgetCount = getFlatFieldMetadataMock({
      ...FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier[
        'supplier-gadget-count-uid'
      ],
      universalIdentifier: 'supplier-gadget-count-uid',
      objectMetadataId: 'supplier-object',
      type: FieldMetadataType.NUMBER,
      formula: { expression: 'count(gadgets)', evaluation: 'STORED' },
    });
    const doubledCount = buildManifestSupplierField({
      name: 'doubledCount',
      expression: 'gadgetCount * 2 + count(gadgets)',
      evaluation: 'STORED',
    });

    expect(setTreesOf([doubledCount, gadgetCount])).toMatchObject({
      [doubledCount.universalIdentifier]: {
        formula: { tree: expect.any(Object), evaluation: 'STORED' },
      },
    });
  });

  it('should let a manifest formula computed on write read another one, listed after it', () => {
    const taxTwice = buildManifestField({
      name: 'taxTwice',
      expression: 'tax * 2',
      evaluation: 'WRITE_TIME',
    });
    const tax = buildManifestField({
      name: 'tax',
      expression: 'price * 0.2',
      evaluation: 'WRITE_TIME',
    });
    const fields = setTreesOf([taxTwice, tax]);

    expect(fields[tax.universalIdentifier]?.formula).toMatchObject({
      tree: { type: 'ARITHMETIC', operator: 'MULTIPLY' },
      evaluation: 'WRITE_TIME',
    });
    expect(fields[taxTwice.universalIdentifier]?.formula).toMatchObject({
      tree: {
        type: 'ARITHMETIC',
        operator: 'MULTIPLY',
        left: {
          type: 'FIELD',
          fieldUniversalIdentifier: tax.universalIdentifier,
        },
      },
      evaluation: 'WRITE_TIME',
    });
  });

  it('should compile formulas reading each other, leaving the cycle to the validator', () => {
    const left = buildManifestSupplierField({
      name: 'left',
      expression: 'right + count(gadgets)',
      evaluation: 'STORED',
    });
    const right = buildManifestSupplierField({
      name: 'right',
      expression: 'left + count(gadgets)',
      evaluation: 'STORED',
    });

    expect(
      setTreesOf([left, right])[right.universalIdentifier]?.formula,
    ).toEqual({ tree: expect.any(Object), evaluation: 'STORED' });
  });

  it('should leave a formula reading a live formula as text computed on read, for the validator to report', () => {
    const tax = buildManifestField({ name: 'tax', expression: 'price * 0.2' });
    const taxTwice = buildManifestField({
      name: 'taxTwice',
      expression: 'tax * 2',
    });

    expect(
      setTreesOf([tax, taxTwice])[taxTwice.universalIdentifier]?.formula,
    ).toEqual({ expression: 'tax * 2', evaluation: 'QUERY_TIME' });
  });
});
