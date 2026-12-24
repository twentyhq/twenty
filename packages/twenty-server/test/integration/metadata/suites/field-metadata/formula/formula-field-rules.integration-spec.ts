import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { createOneRole } from 'test/integration/metadata/suites/role/utils/create-one-role.util';
import { deleteOneRole } from 'test/integration/metadata/suites/role/utils/delete-one-role.util';
import { upsertRowLevelPermissionRules } from 'test/integration/metadata/suites/row-level-permission-predicate/utils/upsert-row-level-permission-rules.util';
import {
  createValidationRule,
  findValidationRules,
} from 'test/integration/metadata/suites/validation-rule/utils/validation-rule-api.util';
import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
  RowLevelPermissionPredicateOperand,
} from 'twenty-shared/types';

const GADGET_NAME_SINGULAR = 'formulaRuleGadget';

const buildIsPriceyFormula = (evaluation: FieldMetadataFormulaEvaluation) => ({
  expression: 'price > 100',
  evaluation,
});

describe('Rules on formula fields', () => {
  let gadgetObjectMetadataId: string;
  let isPriceyFieldMetadataId: string;
  let roleId: string;

  const computeIsPricey = ({
    evaluation,
    expectToFail = false,
  }: {
    evaluation: FieldMetadataFormulaEvaluation;
    expectToFail?: boolean;
  }) =>
    updateOneFieldMetadata({
      expectToFail,
      input: {
        idToUpdate: isPriceyFieldMetadataId,
        updatePayload: { formula: buildIsPriceyFormula(evaluation) },
      },
      gqlFields: 'id',
    });

  beforeAll(async () => {
    const { data: objectData } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: GADGET_NAME_SINGULAR,
        namePlural: `${GADGET_NAME_SINGULAR}s`,
        labelSingular: 'Formula rule gadget',
        labelPlural: 'Formula rule gadgets',
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    gadgetObjectMetadataId = objectData.createOneObject.id;

    await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'price',
        label: 'Price',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: gadgetObjectMetadataId,
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
    });

    const { data: fieldData } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'isPricey',
        label: 'Is pricey',
        type: FieldMetadataType.BOOLEAN,
        objectMetadataId: gadgetObjectMetadataId,
        isLabelSyncedWithName: false,
        formula: buildIsPriceyFormula('QUERY_TIME'),
      },
      gqlFields: 'id',
    });

    isPriceyFieldMetadataId = fieldData.createOneField.id;

    const { data: roleData } = await createOneRole({
      expectToFail: false,
      input: { label: 'Pricey gadgets role', canReadAllObjectRecords: false },
    });

    roleId = roleData.createOneRole.id;
  });

  afterAll(async () => {
    await deleteOneRole({
      expectToFail: false,
      input: { idToDelete: roleId },
    });
    await updateOneObjectMetadata({
      expectToFail: false,
      input: {
        idToUpdate: gadgetObjectMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneObjectMetadata({
      expectToFail: false,
      input: { idToDelete: gadgetObjectMetadataId },
    });
  });

  afterEach(() => computeIsPricey({ evaluation: 'QUERY_TIME' }));

  it('should keep formulas computed on read out of row-level permission rules', async () => {
    const upsertRules = ({
      rules,
      expectToFail = false,
    }: {
      rules: Parameters<
        typeof upsertRowLevelPermissionRules
      >[0]['input']['rules'];
      expectToFail?: boolean;
    }) =>
      upsertRowLevelPermissionRules({
        expectToFail,
        input: { roleId, objectMetadataId: gadgetObjectMetadataId, rules },
      });
    const isPriceyRule = {
      canReadRecords: true,
      predicates: [
        {
          fieldMetadataId: isPriceyFieldMetadataId,
          operand: RowLevelPermissionPredicateOperand.IS,
          value: 'true',
        },
      ],
    };

    const { errors: ruleErrors } = await upsertRules({
      rules: [isPriceyRule],
      expectToFail: true,
    });

    expect(JSON.stringify(ruleErrors)).toContain('computed on read');

    await computeIsPricey({ evaluation: 'WRITE_TIME' });
    await upsertRules({ rules: [isPriceyRule] });

    const { errors: evaluationErrors } = await computeIsPricey({
      evaluation: 'QUERY_TIME',
      expectToFail: true,
    });

    expect(JSON.stringify(evaluationErrors)).toContain(
      'cannot be computed on read while used by 1 row-level permission predicate',
    );

    await upsertRules({ rules: [] });
  });

  it('should keep formulas computed on read out of validation rules', async () => {
    const validationRuleInput = {
      objectMetadataId: gadgetObjectMetadataId,
      name: 'Gadget is pricey',
      expression: 'isPricey',
      message: 'Raise the price',
    };

    const refusal = await createValidationRule(validationRuleInput);

    expect(JSON.stringify(refusal.body.errors)).toContain('computed on read');

    await computeIsPricey({ evaluation: 'WRITE_TIME' });

    const creation = await createValidationRule(validationRuleInput);

    expect(creation.body.errors).toBeUndefined();

    await computeIsPricey({ evaluation: 'QUERY_TIME' });

    expect(await findValidationRules(gadgetObjectMetadataId)).toEqual([
      expect.objectContaining({ expression: 'isPricey', isActive: false }),
    ]);
  });
});
