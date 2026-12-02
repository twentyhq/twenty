import {
  type FieldMetadataFormula,
  FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatFieldMetadataValidationError } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata-validation-error.type';
import { validateFlatFieldMetadataFormula } from 'src/engine/metadata-modules/flat-field-metadata/validators/utils/validate-flat-field-metadata-formula.util';
import {
  FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
} from 'src/engine/metadata-modules/formula-field/__mocks__/formula-field-flat-entity-maps.mock';
import {
  type FormulaSourceUniversalFlatFieldMetadata,
  type FormulaSourceUniversalFlatObjectMetadata,
} from 'src/engine/metadata-modules/formula-field/utils/build-formula-field-descriptors-from-universal-flat-entity-maps.util';
import { setFormulaFieldTrees } from 'src/engine/metadata-modules/formula-field/utils/set-formula-field-trees.util';

type ValidateFormulaArgs = Parameters<
  typeof validateFlatFieldMetadataFormula
>[0];

const buildValidateFormulaArguments = ({
  flatFieldMetadataToValidate,
  ...overrides
}: Partial<Omit<ValidateFormulaArgs, 'flatFieldMetadataToValidate'>> & {
  flatFieldMetadataToValidate: Partial<
    ValidateFormulaArgs['flatFieldMetadataToValidate']
  >;
}): ValidateFormulaArgs => ({
  flatFieldMetadataToValidate: {
    name: 'margin',
    type: FieldMetadataType.NUMBER,
    universalIdentifier: 'gadget-margin-uid',
    formula: { expression: 'price * 0.2' },
    objectMetadataUniversalIdentifier: 'gadget-object-uid',
    isUnique: false,
    isSearchable: false,
    ...flatFieldMetadataToValidate,
  },
  universalFlatObjectMetadataMaps: FORMULA_FLAT_OBJECT_METADATA_MAPS_MOCK,
  universalFlatFieldMetadataMaps: FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK,
  isFormulaFieldEnabled: true,
  ...overrides,
});

const toMessages = (errors: FlatFieldMetadataValidationError[]) =>
  errors.map(({ message }) => ({ message }));

const validateAsWritten = (
  validateFormulaOverrides: Parameters<typeof buildValidateFormulaArguments>[0],
): Pick<FlatFieldMetadataValidationError, 'message'>[] =>
  toMessages(
    validateFlatFieldMetadataFormula(
      buildValidateFormulaArguments(validateFormulaOverrides),
    ),
  );

const addPendingFieldUniversalIdentifiers = ({
  universalFlatObjectMetadata,
  pendingUniversalFlatFieldMetadatas,
}: {
  universalFlatObjectMetadata?: FormulaSourceUniversalFlatObjectMetadata;
  pendingUniversalFlatFieldMetadatas: FormulaSourceUniversalFlatFieldMetadata[];
}) => {
  if (!isDefined(universalFlatObjectMetadata)) {
    return universalFlatObjectMetadata;
  }

  const pendingFieldUniversalIdentifiers = pendingUniversalFlatFieldMetadatas
    .filter(
      ({ objectMetadataUniversalIdentifier }) =>
        objectMetadataUniversalIdentifier ===
        universalFlatObjectMetadata.universalIdentifier,
    )
    .map(({ universalIdentifier }) => universalIdentifier);

  return {
    ...universalFlatObjectMetadata,
    fieldUniversalIdentifiers: [
      ...universalFlatObjectMetadata.fieldUniversalIdentifiers,
      ...pendingFieldUniversalIdentifiers,
    ],
  };
};

const validate = (
  validateFormulaOverrides: Parameters<typeof buildValidateFormulaArguments>[0],
): Pick<FlatFieldMetadataValidationError, 'message'>[] => {
  const validateFormulaArguments = buildValidateFormulaArguments(
    validateFormulaOverrides,
  );
  const pendingUniversalFlatFieldMetadatas = Object.values(
    validateFormulaArguments.pendingUniversalFlatFieldMetadataMaps
      ?.byUniversalIdentifier ?? {},
  ).filter(isDefined);
  const { formula } = setFormulaFieldTrees({
    universalFlatFieldMetadata: {
      ...validateFormulaArguments.flatFieldMetadataToValidate,
      universalSettings: null,
      relationTargetObjectMetadataUniversalIdentifier: null,
    },
    universalFlatObjectMetadataMaps: {
      byUniversalIdentifier: Object.fromEntries(
        Object.entries(
          validateFormulaArguments.universalFlatObjectMetadataMaps
            .byUniversalIdentifier,
        ).map(([objectUniversalIdentifier, universalFlatObjectMetadata]) => [
          objectUniversalIdentifier,
          addPendingFieldUniversalIdentifiers({
            universalFlatObjectMetadata,
            pendingUniversalFlatFieldMetadatas,
          }),
        ]),
      ),
    },
    universalFlatFieldMetadataMaps: {
      byUniversalIdentifier: {
        ...validateFormulaArguments.universalFlatFieldMetadataMaps
          .byUniversalIdentifier,
        ...Object.fromEntries(
          pendingUniversalFlatFieldMetadatas.map(
            (pendingUniversalFlatFieldMetadata) => [
              pendingUniversalFlatFieldMetadata.universalIdentifier,
              pendingUniversalFlatFieldMetadata,
            ],
          ),
        ),
      },
    },
    existingFormula: validateFormulaArguments.existingFormula,
  });

  return toMessages(
    validateFlatFieldMetadataFormula({
      ...validateFormulaArguments,
      flatFieldMetadataToValidate: {
        ...validateFormulaArguments.flatFieldMetadataToValidate,
        formula,
      },
    }),
  );
};

describe('validateFlatFieldMetadataFormula', () => {
  it('should accept a formula over the fields of the object and a to-one relation', () => {
    expect(validate({ flatFieldMetadataToValidate: {} })).toEqual([]);
    expect(
      validate({
        flatFieldMetadataToValidate: {
          type: FieldMetadataType.TEXT,
          formula: { expression: 'supplier.name' },
        },
      }),
    ).toEqual([]);
  });

  it.each([{ formula: null }, { formula: undefined }])(
    'should not validate a field without formula: $formula',
    ({ formula }) => {
      expect(
        validate({
          flatFieldMetadataToValidate: { formula, isUnique: true },
          isFormulaFieldEnabled: false,
        }),
      ).toEqual([]);
    },
  );

  it('should refuse a new or changed formula when the feature is not enabled', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {},
        isFormulaFieldEnabled: false,
      }),
    ).toEqual([
      { message: 'Formula fields are not enabled for this workspace' },
    ]);
    expect(
      validate({
        flatFieldMetadataToValidate: {},
        existingFormula: { expression: 'price * 0.1' },
        isFormulaFieldEnabled: false,
      }),
    ).toEqual([
      { message: 'Formula fields are not enabled for this workspace' },
    ]);
  });

  it('should refuse a formula whose evaluation alone changed when the feature is not enabled', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: { expression: 'price * 0.2', evaluation: 'STORED' },
        },
        existingFormula: { expression: 'price * 0.2' },
        isFormulaFieldEnabled: false,
      }),
    ).toEqual([
      { message: 'Formula fields are not enabled for this workspace' },
    ]);
  });

  it('should let an unchanged formula through when the feature is not enabled', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {},
        existingFormula: { expression: 'price * 0.2' },
        isFormulaFieldEnabled: false,
      }),
    ).toEqual([]);
  });

  it('should let a formula through unchanged when the feature is not enabled, once converted to a tree', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: {
            tree: {
              type: 'ARITHMETIC',
              operator: 'MULTIPLY',
              left: {
                type: 'FIELD',
                fieldUniversalIdentifier: 'gadget-price-uid',
              },
              right: { type: 'LITERAL', value: 0.2 },
            },
          },
        },
        existingFormula: { expression: 'price*0.2' },
        isFormulaFieldEnabled: false,
      }),
    ).toEqual([]);
  });

  it('should refuse a tree that is not an expression tree', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: { tree: { type: 'ARITHMETIC' } },
        },
      }),
    ).toEqual([
      {
        message:
          'Invalid formula: its tree is not an expression tree, write the formula as text instead',
      },
    ]);
  });

  it('should refuse a formula whose value does not fit the field type', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: { expression: 'supplier.name' },
        },
      }),
    ).toEqual([
      {
        message: 'Invalid formula: This field needs a number, but got text',
      },
    ]);
    expect(
      validate({
        flatFieldMetadataToValidate: {
          type: FieldMetadataType.BOOLEAN,
          formula: { expression: 'price > "cheap"' },
        },
      }),
    ).toEqual([
      { message: 'Invalid formula: ">" cannot mix a number and text' },
    ]);
  });

  it('should refuse a formula on a field type that cannot hold one', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: { type: FieldMetadataType.ADDRESS },
      }),
    ).toEqual([{ message: 'Field type ADDRESS does not support formulas' }]);
  });

  it('should require a valid currency code expression on a currency formula', () => {
    const validateCurrency = (currencyCodeExpression?: string) =>
      validate({
        flatFieldMetadataToValidate: {
          type: FieldMetadataType.CURRENCY,
          formula: {
            expression: 'price * 1000000',
            ...(isDefined(currencyCodeExpression)
              ? { currencyCodeExpression }
              : {}),
          },
        },
      });

    expect(validateCurrency('supplier.revenue.currencyCode')).toEqual([]);
    expect(validateCurrency('"USD"')).toEqual([]);
    expect(validateCurrency()).toEqual([
      {
        message:
          'Invalid formula: A currency formula needs a currency code expression',
      },
    ]);
    expect(validateCurrency('missing')).toEqual([
      { message: expect.stringContaining('Invalid formula') },
    ]);
  });

  it('should refuse a changed currency code expression when the feature is not enabled', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          type: FieldMetadataType.CURRENCY,
          formula: {
            expression: 'price',
            currencyCodeExpression: '"EUR"',
          },
        },
        existingFormula: {
          expression: 'price',
          currencyCodeExpression: '"USD"',
        },
        isFormulaFieldEnabled: false,
      }),
    ).toEqual([
      { message: 'Formula fields are not enabled for this workspace' },
    ]);
  });

  it('should refuse a formula without expression', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: { expression: '' },
        },
      }),
    ).toEqual([{ message: 'Formula must have a non-empty expression' }]);
  });

  it('should refuse a unique or searchable formula field', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: { isUnique: true, isSearchable: true },
      }),
    ).toEqual([
      { message: 'A formula field cannot be unique' },
      { message: 'A formula field cannot be searchable' },
    ]);
  });

  it.each([
    {
      reason: 'itself',
      expression: 'margin + 1',
      message: 'Invalid formula: Unknown field "margin"',
    },
    {
      reason: 'another formula field',
      expression: 'total * 2',
      message: 'Invalid formula: Unknown field "total"',
    },
    {
      reason: 'a formula field of the related record',
      expression: 'arrayLength(supplier.shout)',
      message: 'Invalid formula: Unknown field "shout" on "supplier"',
    },
    {
      reason: 'a previous value',
      expression: 'previous.price',
      message:
        'Invalid formula: "previous.price" reads a previous value, which a formula cannot use',
    },
  ])('should refuse a formula reading $reason', ({ expression, message }) => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: { expression },
        },
      }),
    ).toEqual([{ message }]);
  });

  it('should refuse a formula that compiles but was left as text', () => {
    expect(validateAsWritten({ flatFieldMetadataToValidate: {} })).toEqual([
      {
        message:
          'Invalid formula: it could not be compiled together with the formulas it reads',
      },
    ]);
  });

  it('should let an unchanged formula left as text through, so other properties stay editable', () => {
    expect(
      validateAsWritten({
        flatFieldMetadataToValidate: {},
        existingFormula: { expression: 'price * 0.2' },
      }),
    ).toEqual([]);
  });

  it('should let a formula read a field created in the same build', () => {
    const [pendingUniversalFlatFieldMetadata] = Object.values(
      FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier,
    ).flatMap((flatFieldMetadata) =>
      flatFieldMetadata?.name === 'price'
        ? [{ ...flatFieldMetadata, name: 'cost', universalIdentifier: 'cost' }]
        : [],
    );

    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: { expression: 'price - cost' },
        },
        pendingUniversalFlatFieldMetadataMaps: {
          byUniversalIdentifier: { cost: pendingUniversalFlatFieldMetadata },
        },
      }),
    ).toEqual([]);
  });

  it('should refuse an unknown evaluation instead of dropping it', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          formula: {
            expression: 'price * 0.2',
            evaluation: 'stored' as FieldMetadataFormula['evaluation'],
          },
        },
      }),
    ).toEqual([
      {
        message:
          'Unknown formula evaluation "stored": use QUERY_TIME, WRITE_TIME or STORED',
      },
    ]);
  });

  it('should refuse a live formula that aggregates related records', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          name: 'averagePrice',
          universalIdentifier: 'supplier-average-price-uid',
          objectMetadataUniversalIdentifier: 'supplier-object-uid',
          formula: {
            expression: 'avg(gadgets.price)',
            evaluation: 'QUERY_TIME',
          },
        },
      }),
    ).toEqual([
      {
        message:
          'Invalid formula: A formula that aggregates related records must be stored, as it is too costly to compute on every read',
      },
    ]);
  });

  it('should refuse making a stored formula live while another formula reads it', () => {
    const gadgetCountFlatFieldMetadata =
      FORMULA_FLAT_FIELD_METADATA_MAPS_MOCK.byUniversalIdentifier[
        'supplier-gadget-count-uid'
      ];

    if (!isDefined(gadgetCountFlatFieldMetadata)) {
      throw new Error('Missing gadgetCount mock');
    }

    const validateMakingGadgetCountLive = (
      evaluation: FieldMetadataFormula['evaluation'],
    ) =>
      validate({
        flatFieldMetadataToValidate: {
          name: 'gadgetCount',
          universalIdentifier: 'supplier-gadget-count-uid',
          objectMetadataUniversalIdentifier: 'supplier-object-uid',
          formula: { expression: '5', evaluation },
        },
        existingFormula: gadgetCountFlatFieldMetadata.formula,
        pendingUniversalFlatFieldMetadataMaps: {
          byUniversalIdentifier: {
            'supplier-doubled-count-uid': {
              ...gadgetCountFlatFieldMetadata,
              name: 'doubledCount',
              universalIdentifier: 'supplier-doubled-count-uid',
              formula: {
                tree: {
                  type: 'ARITHMETIC',
                  operator: 'MULTIPLY',
                  left: {
                    type: 'FIELD',
                    fieldUniversalIdentifier: 'supplier-gadget-count-uid',
                  },
                  right: { type: 'LITERAL', value: 2 },
                },
              },
            },
          },
        },
      });

    expect(validateMakingGadgetCountLive('QUERY_TIME')).toEqual([
      {
        message:
          'Other formulas read this one, so it must stay stored: doubledCount',
      },
    ]);
    expect(validateMakingGadgetCountLive('STORED')).toEqual([]);
  });
  it.each([
    {
      reason: 'a related record',
      expression: 'price * supplier.revenue.amountMicros',
      message:
        'Invalid formula: A formula computed on save reads only its own record, and "supplier" is a relation. Compute it in the background instead.',
    },
    {
      reason: 'now',
      expression: 'dateDiff(now, now, "DAY") + price',
      message:
        'Invalid formula: A stored formula cannot read "now". Read it from a live formula instead.',
    },
  ])(
    'should refuse a formula computed on save reading $reason',
    ({ expression, message }) => {
      expect(
        validate({
          flatFieldMetadataToValidate: {
            formula: { expression, evaluation: 'WRITE_TIME' },
          },
        }),
      ).toEqual([{ message }]);
    },
  );

  it('should refuse a formula computed on save reading a background formula of its record', () => {
    expect(
      validate({
        flatFieldMetadataToValidate: {
          name: 'doubledCount',
          universalIdentifier: 'supplier-doubled-count-uid',
          objectMetadataUniversalIdentifier: 'supplier-object-uid',
          formula: { expression: 'gadgetCount * 2', evaluation: 'WRITE_TIME' },
        },
      }),
    ).toEqual([
      {
        message:
          'Invalid formula: A formula computed on save cannot read "gadgetCount", which is computed in the background. Compute it in the background too.',
      },
    ]);
  });

  it('should keep computed on save a formula that formulas computed on save read', () => {
    const buildWriteTimeFormula = ({
      name,
      readFieldUniversalIdentifier,
    }: {
      name: string;
      readFieldUniversalIdentifier: string;
    }) =>
      getFlatFieldMetadataMock({
        universalIdentifier: `gadget-${name}-uid`,
        name,
        type: FieldMetadataType.NUMBER,
        objectMetadataId: 'gadget-object',
        objectMetadataUniversalIdentifier: 'gadget-object-uid',
        formula: {
          tree: {
            type: 'FIELD',
            fieldUniversalIdentifier: readFieldUniversalIdentifier,
          },
          evaluation: 'WRITE_TIME',
        },
      });
    const netPrice = buildWriteTimeFormula({
      name: 'netPrice',
      readFieldUniversalIdentifier: 'gadget-price-uid',
    });
    const validateMovingNetPrice = ({
      evaluation,
      existingFormula = netPrice.formula,
    }: {
      evaluation: 'QUERY_TIME' | 'STORED' | 'WRITE_TIME';
      existingFormula?: typeof netPrice.formula;
    }) =>
      validate({
        flatFieldMetadataToValidate: {
          name: 'netPrice',
          universalIdentifier: netPrice.universalIdentifier,
          formula: { expression: 'price', evaluation },
        },
        existingFormula,
        pendingUniversalFlatFieldMetadataMaps: {
          byUniversalIdentifier: {
            'gadget-roundedPrice-uid': buildWriteTimeFormula({
              name: 'roundedPrice',
              readFieldUniversalIdentifier: netPrice.universalIdentifier,
            }),
          },
        },
      });

    const mustStayComputedOnSave = [
      {
        message:
          'Formulas computed on save read this one, so it must stay computed on save: roundedPrice',
      },
    ];
    const mustStayStored = [
      {
        message:
          'Other formulas read this one, so it must stay stored: roundedPrice',
      },
    ];

    expect(validateMovingNetPrice({ evaluation: 'WRITE_TIME' })).toEqual([]);
    expect(validateMovingNetPrice({ evaluation: 'STORED' })).toEqual(
      mustStayComputedOnSave,
    );
    expect(validateMovingNetPrice({ evaluation: 'QUERY_TIME' })).toEqual(
      mustStayStored,
    );
    expect(
      validateMovingNetPrice({ evaluation: 'STORED', existingFormula: null }),
    ).toEqual(mustStayComputedOnSave);
    expect(
      validateMovingNetPrice({
        evaluation: 'QUERY_TIME',
        existingFormula: null,
      }),
    ).toEqual(mustStayStored);
  });
});
