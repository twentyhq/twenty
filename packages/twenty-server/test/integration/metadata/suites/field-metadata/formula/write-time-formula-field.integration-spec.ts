import gql from 'graphql-tag';
import { isNonEmptyString } from '@sniptt/guards';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { createRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-relation-between-objects.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import {
  createValidationRule,
  deleteValidationRule,
} from 'test/integration/metadata/suites/validation-rule/utils/validation-rule-api.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
  RelationType,
} from 'twenty-shared/types';
import {
  getFieldMetadataFormulaEvaluation,
  isDefined,
} from 'twenty-shared/utils';

import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';

const SUPPLIER_NAME_SINGULAR = 'writeTimeFormulaSupplier';
const GADGET_NAME_SINGULAR = 'writeTimeFormulaGadget';

describe('Formula fields computed on write', () => {
  let supplierObjectMetadataId: string;
  let gadgetObjectMetadataId: string;
  let supplierId: string;
  let existingGadgetId: string;
  let gadgetId: string;

  const createObject = async (nameSingular: string): Promise<string> => {
    const {
      data: {
        createOneObject: { id },
      },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular,
        namePlural: `${nameSingular}s`,
        labelSingular: nameSingular,
        labelPlural: `${nameSingular}s`,
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    return id;
  };

  const buildFieldInput = ({
    objectMetadataId,
    name,
    expression,
    evaluation,
  }: {
    objectMetadataId: string;
    name: string;
    expression?: string;
    evaluation?: FieldMetadataFormulaEvaluation;
  }) => ({
    name,
    label: name,
    type: FieldMetadataType.NUMBER,
    objectMetadataId,
    isLabelSyncedWithName: false,
    ...(isNonEmptyString(expression)
      ? { formula: { expression, evaluation } }
      : {}),
  });

  const createField = async (field: Parameters<typeof buildFieldInput>[0]) => {
    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: buildFieldInput(field),
      gqlFields: 'id formula',
    });

    return createOneField;
  };

  const runGraphqlOperation = async ({
    query,
    variables = {},
  }: {
    query: string;
    variables?: Record<string, unknown>;
  }) => {
    const response = await makeGraphqlApiRequest({
      query: gql(query),
      variables,
    });

    expect(response.body.errors).toBeUndefined();

    return response.body.data;
  };

  const createGadget = async (data: Record<string, unknown>) =>
    (
      await runGraphqlOperation({
        query: `mutation CreateGadget($data: WriteTimeFormulaGadgetCreateInput!) {
          createWriteTimeFormulaGadget(data: $data) { id total doubledTotal }
        }`,
        variables: { data },
      })
    ).createWriteTimeFormulaGadget;

  const readGadget = async (id: string) =>
    (
      await runGraphqlOperation({
        query: `query FindGadget($id: UUID!) {
          writeTimeFormulaGadget(filter: { id: { eq: $id } }) { price quantity total doubledTotal }
        }`,
        variables: { id },
      })
    ).writeTimeFormulaGadget;

  const spyOnGadgetUpdatedFields = () => {
    const emitEventSpy = jest.spyOn(
      getAppProviderByClassName<WorkspaceEventEmitter>('WorkspaceEventEmitter'),
      'emitDatabaseBatchEvent',
    );

    return (): string[][] =>
      emitEventSpy.mock.calls.flatMap(([databaseBatchEvent]) =>
        databaseBatchEvent?.objectMetadataNameSingular ===
          GADGET_NAME_SINGULAR &&
        databaseBatchEvent.action === DatabaseEventAction.UPDATED
          ? databaseBatchEvent.events.flatMap(({ properties }) =>
              'updatedFields' in properties &&
              isDefined(properties.updatedFields)
                ? [properties.updatedFields]
                : [],
            )
          : [],
      );
  };

  beforeAll(async () => {
    supplierObjectMetadataId = await createObject(SUPPLIER_NAME_SINGULAR);
    gadgetObjectMetadataId = await createObject(GADGET_NAME_SINGULAR);

    for (const name of ['price', 'quantity']) {
      await createField({ objectMetadataId: gadgetObjectMetadataId, name });
    }

    await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'rate',
    });
    await createRelationBetweenObjects({
      objectMetadataId: gadgetObjectMetadataId,
      targetObjectMetadataId: supplierObjectMetadataId,
      type: FieldMetadataType.RELATION,
      relationType: RelationType.MANY_TO_ONE,
      name: 'supplier',
      label: 'Supplier',
      targetFieldLabel: 'Gadgets',
    });

    supplierId = (
      await runGraphqlOperation({
        query: `mutation { createWriteTimeFormulaSupplier(data: { name: "Acme", rate: 3 }) { id } }`,
      })
    ).createWriteTimeFormulaSupplier.id;

    // Created before the formulas, so its first values come from the backfill
    existingGadgetId = (
      await runGraphqlOperation({
        query: `mutation CreateGadget($data: WriteTimeFormulaGadgetCreateInput!) {
          createWriteTimeFormulaGadget(data: $data) { id }
        }`,
        variables: { data: { name: 'Widget', price: 10, quantity: 2 } },
      })
    ).createWriteTimeFormulaGadget.id;

    const totalField = await createField({
      objectMetadataId: gadgetObjectMetadataId,
      name: 'total',
      expression: 'price * quantity',
      evaluation: 'WRITE_TIME',
    });

    expect(getFieldMetadataFormulaEvaluation(totalField)).toBe('WRITE_TIME');

    const doubledTotalField = await createField({
      objectMetadataId: gadgetObjectMetadataId,
      name: 'doubledTotal',
      expression: 'total * 2',
      evaluation: 'WRITE_TIME',
    });

    expect(getFieldMetadataFormulaEvaluation(doubledTotalField)).toBe(
      'WRITE_TIME',
    );
  });

  afterAll(async () => {
    for (const objectMetadataId of [
      gadgetObjectMetadataId,
      supplierObjectMetadataId,
    ]) {
      await updateOneObjectMetadata({
        expectToFail: false,
        input: {
          idToUpdate: objectMetadataId,
          updatePayload: { isActive: false },
        },
      });
      await deleteOneObjectMetadata({
        expectToFail: false,
        input: { idToDelete: objectMetadataId },
      });
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should backfill the records created before the formula', async () => {
    await waitForAllJobsToFinish();

    expect(await readGadget(existingGadgetId)).toMatchObject({
      total: 20,
      doubledTotal: 40,
    });
  });

  it('should return the formulas of a created record, one reading the other', async () => {
    const createdGadget = await createGadget({
      name: 'Sprocket',
      price: 5,
      quantity: 3,
      supplierId,
    });

    expect(createdGadget).toMatchObject({ total: 15, doubledTotal: 30 });

    gadgetId = createdGadget.id;
  });

  it('should return the new values of an update and carry them in its single event', async () => {
    await waitForAllJobsToFinish();

    const findGadgetUpdatedFields = spyOnGadgetUpdatedFields();
    const { updateWriteTimeFormulaGadget } = await runGraphqlOperation({
      query: `mutation UpdateGadget($id: UUID!) {
        updateWriteTimeFormulaGadget(id: $id, data: { quantity: 4 }) { total doubledTotal }
      }`,
      variables: { id: gadgetId },
    });

    expect(updateWriteTimeFormulaGadget).toEqual({
      total: 20,
      doubledTotal: 40,
    });

    await waitForAllJobsToFinish();

    expect(findGadgetUpdatedFields()).toEqual([
      expect.arrayContaining(['quantity', 'total', 'doubledTotal']),
    ]);
  });

  it('should carry the formulas in the event of an update that moves the record out of its filter', async () => {
    const findGadgetUpdatedFields = spyOnGadgetUpdatedFields();

    await runGraphqlOperation({
      query: `mutation {
        updateWriteTimeFormulaGadgets(filter: { quantity: { eq: 4 } }, data: { quantity: 6 }) { id }
      }`,
    });
    await waitForAllJobsToFinish();

    expect(findGadgetUpdatedFields()).toEqual([
      expect.arrayContaining(['quantity', 'total', 'doubledTotal']),
    ]);
    expect(await readGadget(gadgetId)).toMatchObject({
      total: 30,
      doubledTotal: 60,
    });
  });

  it('should reject a write whose computed formula breaks a validation rule, and save none of it', async () => {
    const {
      body: {
        data: { createValidationRule: validationRule },
      },
    } = await createValidationRule({
      objectMetadataId: gadgetObjectMetadataId,
      name: 'Total stays low',
      expression: 'total <= 100',
      message: 'Total is too high',
    });

    const response = await makeGraphqlApiRequest({
      query: gql(`mutation UpdateGadget($id: UUID!) {
        updateWriteTimeFormulaGadget(id: $id, data: { quantity: 50 }) { id }
      }`),
      variables: { id: gadgetId },
    });

    await deleteValidationRule(validationRule.id);

    expect(response.body.errors?.[0]?.message).toContain('Total is too high');
    expect(await readGadget(gadgetId)).toMatchObject({
      quantity: 6,
      total: 30,
    });
  });

  it('should refuse a formula computed on write that reads a related record', async () => {
    const { errors } = await createOneFieldMetadata({
      expectToFail: true,
      input: buildFieldInput({
        objectMetadataId: gadgetObjectMetadataId,
        name: 'ratedPrice',
        expression: 'price * supplier.rate',
        evaluation: 'WRITE_TIME',
      }),
      gqlFields: 'id',
    });

    expect(JSON.stringify(errors)).toContain(
      'A formula computed on save reads only its own record',
    );
  });

  it('should recompute in the background a stored formula reading a formula computed on write', async () => {
    const totalCountField = await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'gadgetTotal',
      expression: 'sum(gadgets.total)',
    });

    expect(getFieldMetadataFormulaEvaluation(totalCountField)).toBe('STORED');

    const readSupplierGadgetTotal = async () => {
      await waitForAllJobsToFinish();

      return (
        await runGraphqlOperation({
          query: `query FindSupplier($id: UUID!) {
            writeTimeFormulaSupplier(filter: { id: { eq: $id } }) { gadgetTotal }
          }`,
          variables: { id: supplierId },
        })
      ).writeTimeFormulaSupplier.gadgetTotal;
    };

    expect(await readSupplierGadgetTotal()).toBe(30);

    await runGraphqlOperation({
      query: `mutation UpdateGadget($id: UUID!) {
        updateWriteTimeFormulaGadget(id: $id, data: { price: 10 }) { id }
      }`,
      variables: { id: gadgetId },
    });

    expect(await readSupplierGadgetTotal()).toBe(60);
  });

  it('should backfill again when the expression changes', async () => {
    const [{ id: totalFieldMetadataId }] = await global.testDataSource.query(
      `SELECT "id" FROM core."fieldMetadata" WHERE "objectMetadataId" = $1 AND "name" = 'total'`,
      [gadgetObjectMetadataId],
    );

    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: totalFieldMetadataId,
        updatePayload: { formula: { expression: 'price * quantity + 1' } },
      },
      gqlFields: 'id',
    });
    await waitForAllJobsToFinish();

    expect(await readGadget(existingGadgetId)).toMatchObject({
      total: 21,
      doubledTotal: 42,
    });
  });
});
