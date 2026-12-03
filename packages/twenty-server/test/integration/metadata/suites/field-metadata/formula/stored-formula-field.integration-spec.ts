import gql from 'graphql-tag';
import { isNonEmptyString } from '@sniptt/guards';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { createRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-relation-between-objects.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { expectEventually } from 'test/integration/utils/expect-eventually.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import {
  getFieldMetadataFormulaEvaluation,
  isDefined,
} from 'twenty-shared/utils';

import { STORED_FORMULA_FIELD_RECOMPUTE_DEBOUNCE_MS } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-recompute-debounce-ms.constant';
import { type StoredFormulaFieldComputationService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-computation.service';
import { type StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { type WorkspaceRepository } from 'src/engine/twenty-orm/repository/workspace-repository';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { DatabaseEventAction } from 'src/engine/workspace-event-emitter/enums/database-event-action';
import { type WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

const SUPPLIER_NAME_SINGULAR = 'storedFormulaSupplier';
const GADGET_NAME_SINGULAR = 'storedFormulaGadget';
type GadgetSupplierCounts = {
  supplierGadgetCount: number | null;
  supplierDoubledGadgetCount: number | null;
};

const SUPPLIER_GQL_FIELDS =
  'gadgetCount stockValue lastReleasedAt averagePrice weightedCount doubledGadgetCount';

const acquireRecomputeRunOrThrow = async (
  storedFormulaFieldDirtyRecordService: StoredFormulaFieldDirtyRecordService,
  runScope: { workspaceId: string; objectMetadataId: string },
): Promise<string> => {
  const runToken =
    await storedFormulaFieldDirtyRecordService.acquireRecomputeRun(runScope);

  if (!isDefined(runToken)) {
    throw new Error('Expected to acquire the recompute run');
  }

  return runToken;
};

describe('Stored formula fields', () => {
  let supplierObjectMetadataId: string;
  let gadgetObjectMetadataId: string;
  let gadgetCountFieldMetadataId: string;
  let firstSupplierId: string;
  let secondSupplierId: string;
  let firstGadgetId: string;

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

  const createField = async ({
    objectMetadataId,
    name,
    type,
    expression,
    evaluation,
  }: {
    objectMetadataId: string;
    name: string;
    type: FieldMetadataType;
    expression?: string;
    evaluation?: 'STORED';
  }) => {
    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name,
        label: name,
        type,
        objectMetadataId,
        isLabelSyncedWithName: false,
        ...(isNonEmptyString(expression)
          ? { formula: { expression, evaluation } }
          : {}),
      },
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
        query: `mutation CreateGadget($data: StoredFormulaGadgetCreateInput!) {
          createStoredFormulaGadget(data: $data) { id }
        }`,
        variables: { data },
      })
    ).createStoredFormulaGadget.id;

  const updateGadget = ({
    id,
    data,
  }: {
    id: string;
    data: Record<string, unknown>;
  }) =>
    runGraphqlOperation({
      query: `mutation UpdateGadget($id: UUID!, $data: StoredFormulaGadgetUpdateInput!) {
        updateStoredFormulaGadget(id: $id, data: $data) { id }
      }`,
      variables: { id, data },
    });

  const readSupplierWithoutWaiting = async (id: string) =>
    (
      await runGraphqlOperation({
        query: `query FindSupplier($id: UUID!) {
          storedFormulaSupplier(filter: { id: { eq: $id } }) { ${SUPPLIER_GQL_FIELDS} }
        }`,
        variables: { id },
      })
    ).storedFormulaSupplier;

  const findSupplier = async (id: string) => {
    await waitForAllJobsToFinish();

    return readSupplierWithoutWaiting(id);
  };

  const findGadgetsOfSupplier = async (supplierId: string) => {
    await waitForAllJobsToFinish();

    return (
      await runGraphqlOperation({
        query: `query FindGadgets($supplierId: UUID!) {
          storedFormulaGadgets(filter: { supplierId: { eq: $supplierId } }) {
            edges { node { supplierGadgetCount supplierDoubledGadgetCount } }
          }
        }`,
        variables: { supplierId },
      })
    ).storedFormulaGadgets.edges.map(
      ({ node }: { node: GadgetSupplierCounts }) => node,
    );
  };

  beforeAll(async () => {
    supplierObjectMetadataId = await createObject(SUPPLIER_NAME_SINGULAR);
    gadgetObjectMetadataId = await createObject(GADGET_NAME_SINGULAR);

    for (const [name, type] of [
      ['price', FieldMetadataType.NUMBER],
      ['quantity', FieldMetadataType.NUMBER],
      ['releasedAt', FieldMetadataType.DATE_TIME],
    ] as const) {
      await createField({
        objectMetadataId: gadgetObjectMetadataId,
        name,
        type,
      });
    }

    await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'weight',
      type: FieldMetadataType.NUMBER,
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

    firstSupplierId = (
      await runGraphqlOperation({
        query: `mutation { createStoredFormulaSupplier(data: { name: "Acme", weight: 2 }) { id } }`,
      })
    ).createStoredFormulaSupplier.id;
    secondSupplierId = (
      await runGraphqlOperation({
        query: `mutation { createStoredFormulaSupplier(data: { name: "Globex" }) { id } }`,
      })
    ).createStoredFormulaSupplier.id;

    // Created before the formulas, so their first values come from the backfill
    firstGadgetId = await createGadget({
      name: 'Widget',
      price: 10,
      quantity: 2,
      releasedAt: '2026-01-15T10:00:00.000Z',
      supplierId: firstSupplierId,
    });
    await createGadget({
      name: 'Sprocket',
      price: 5,
      quantity: 0,
      releasedAt: '2026-03-01T10:00:00.000Z',
      supplierId: firstSupplierId,
    });

    const gadgetCountField = await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'gadgetCount',
      type: FieldMetadataType.NUMBER,
      expression: 'count(gadgets)',
      evaluation: 'STORED',
    });

    gadgetCountFieldMetadataId = gadgetCountField.id;

    expect(getFieldMetadataFormulaEvaluation(gadgetCountField)).toBe('STORED');

    await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'stockValue',
      type: FieldMetadataType.NUMBER,
      expression: 'sum(gadgets.price, gadgets.quantity > 0)',
      evaluation: 'STORED',
    });
    await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'lastReleasedAt',
      type: FieldMetadataType.DATE_TIME,
      expression: 'max(gadgets.releasedAt)',
      evaluation: 'STORED',
    });
    await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'weightedCount',
      type: FieldMetadataType.NUMBER,
      expression: 'count(gadgets) * weight',
      evaluation: 'STORED',
    });

    const averagePriceField = await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'averagePrice',
      type: FieldMetadataType.NUMBER,
      expression: 'stockValue / gadgetCount',
    });

    expect(getFieldMetadataFormulaEvaluation(averagePriceField)).toBe(
      'QUERY_TIME',
    );

    await createField({
      objectMetadataId: supplierObjectMetadataId,
      name: 'doubledGadgetCount',
      type: FieldMetadataType.NUMBER,
      expression: 'gadgetCount * 2',
      evaluation: 'STORED',
    });

    for (const [name, expression] of [
      ['supplierGadgetCount', 'supplier.gadgetCount'],
      ['supplierDoubledGadgetCount', 'supplier.doubledGadgetCount'],
    ]) {
      await createField({
        objectMetadataId: gadgetObjectMetadataId,
        name,
        type: FieldMetadataType.NUMBER,
        expression,
        evaluation: 'STORED',
      });
    }
  });

  afterEach(() => {
    jest.restoreAllMocks();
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

  it('should backfill the stored formulas of existing records, and read them from a query-time formula', async () => {
    expect(await findSupplier(firstSupplierId)).toEqual({
      gadgetCount: 2,
      stockValue: 10,
      lastReleasedAt: '2026-03-01T10:00:00.000Z',
      weightedCount: 4,
      averagePrice: 5,
      doubledGadgetCount: 4,
    });
    expect(await findSupplier(secondSupplierId)).toMatchObject({
      gadgetCount: 0,
      stockValue: null,
      lastReleasedAt: null,
    });
  });

  it('should recompute when a related record is created', async () => {
    await createGadget({
      name: 'Gizmo',
      price: 7,
      quantity: 1,
      supplierId: secondSupplierId,
    });

    expect(await findSupplier(secondSupplierId)).toMatchObject({
      gadgetCount: 1,
      stockValue: 7,
    });
  });

  it('should recompute when an aggregated or filtered field changes', async () => {
    await updateGadget({ id: firstGadgetId, data: { price: 20 } });

    expect(await findSupplier(firstSupplierId)).toMatchObject({
      stockValue: 20,
    });

    await updateGadget({ id: firstGadgetId, data: { quantity: 0 } });

    expect(await findSupplier(firstSupplierId)).toMatchObject({
      stockValue: null,
    });
  });

  it('should recompute when a field of the record itself changes', async () => {
    await runGraphqlOperation({
      query: `mutation UpdateSupplier($id: UUID!) {
        updateStoredFormulaSupplier(id: $id, data: { weight: 3 }) { id }
      }`,
      variables: { id: firstSupplierId },
    });

    expect(await findSupplier(firstSupplierId)).toMatchObject({
      weightedCount: 6,
    });
  });

  it('should recompute both records when a related record moves', async () => {
    await updateGadget({
      id: firstGadgetId,
      data: { supplierId: secondSupplierId },
    });

    expect(await findSupplier(firstSupplierId)).toMatchObject({
      gadgetCount: 1,
    });
    expect(await findSupplier(secondSupplierId)).toMatchObject({
      gadgetCount: 2,
    });
  });

  it('should leave out a deleted related record, count it again once restored, and leave out a destroyed one', async () => {
    const filter = { id: { in: [firstGadgetId] } };

    await runGraphqlOperation({
      query: `mutation DeleteGadgets($filter: StoredFormulaGadgetFilterInput!) {
        deleteStoredFormulaGadgets(filter: $filter) { id }
      }`,
      variables: { filter },
    });

    expect(await findSupplier(secondSupplierId)).toMatchObject({
      gadgetCount: 1,
    });

    await runGraphqlOperation({
      query: `mutation RestoreGadgets($filter: StoredFormulaGadgetFilterInput!) {
        restoreStoredFormulaGadgets(filter: $filter) { id }
      }`,
      variables: { filter },
    });

    expect(await findSupplier(secondSupplierId)).toMatchObject({
      gadgetCount: 2,
    });

    await runGraphqlOperation({
      query: `mutation DeleteGadgets($filter: StoredFormulaGadgetFilterInput!) {
        deleteStoredFormulaGadgets(filter: $filter) { id }
      }`,
      variables: { filter },
    });
    await runGraphqlOperation({
      query: `mutation DestroyGadgets($filter: StoredFormulaGadgetFilterInput!) {
        destroyStoredFormulaGadgets(filter: $filter) { id }
      }`,
      variables: { filter },
    });

    expect(await findSupplier(secondSupplierId)).toMatchObject({
      gadgetCount: 1,
    });
  });

  it('should recompute a record whose previous recompute died after taking it', async () => {
    await createGadget({
      name: 'Doohickey',
      price: 3,
      quantity: 1,
      supplierId: firstSupplierId,
    });

    const takenRecordIds =
      await getAppProviderByClassName<StoredFormulaFieldDirtyRecordService>(
        'StoredFormulaFieldDirtyRecordService',
      ).popDirtyRecordIds({
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        objectMetadataId: supplierObjectMetadataId,
        size: 100,
      });

    expect(takenRecordIds).toContain(firstSupplierId);
    expect(await findSupplier(firstSupplierId)).toMatchObject({
      gadgetCount: 2,
    });
  });

  it('should recompute a record marked dirty while another recompute is running', async () => {
    const storedFormulaFieldDirtyRecordService =
      getAppProviderByClassName<StoredFormulaFieldDirtyRecordService>(
        'StoredFormulaFieldDirtyRecordService',
      );
    const runScope = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadataId: supplierObjectMetadataId,
    };

    const runToken = await acquireRecomputeRunOrThrow(
      storedFormulaFieldDirtyRecordService,
      runScope,
    );

    try {
      await createGadget({
        name: 'Gizmo',
        price: 1,
        quantity: 0,
        supplierId: firstSupplierId,
      });

      // Lets the scheduled recompute run into the held lock and reschedule itself
      await new Promise((resolve) =>
        setTimeout(resolve, STORED_FORMULA_FIELD_RECOMPUTE_DEBOUNCE_MS * 2),
      );

      expect(await readSupplierWithoutWaiting(firstSupplierId)).toMatchObject({
        gadgetCount: 2,
      });
    } finally {
      await storedFormulaFieldDirtyRecordService.releaseRecomputeRun({
        ...runScope,
        runToken,
      });
    }

    expect(await findSupplier(firstSupplierId)).toMatchObject({
      gadgetCount: 3,
    });
  });

  it('should keep a recompute lock that a run which lost it tries to release', async () => {
    const storedFormulaFieldDirtyRecordService =
      getAppProviderByClassName<StoredFormulaFieldDirtyRecordService>(
        'StoredFormulaFieldDirtyRecordService',
      );
    const runScope = {
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadataId: supplierObjectMetadataId,
    };
    const runToken = await acquireRecomputeRunOrThrow(
      storedFormulaFieldDirtyRecordService,
      runScope,
    );

    try {
      expect(
        await storedFormulaFieldDirtyRecordService.acquireRecomputeRun(
          runScope,
        ),
      ).toBeUndefined();

      await storedFormulaFieldDirtyRecordService.releaseRecomputeRun({
        ...runScope,
        runToken: 'a run whose lock expired',
      });

      expect(
        await storedFormulaFieldDirtyRecordService.acquireRecomputeRun(
          runScope,
        ),
      ).toBeUndefined();
    } finally {
      await storedFormulaFieldDirtyRecordService.releaseRecomputeRun({
        ...runScope,
        runToken,
      });
    }

    const nextRunToken = await acquireRecomputeRunOrThrow(
      storedFormulaFieldDirtyRecordService,
      runScope,
    );
    await storedFormulaFieldDirtyRecordService.releaseRecomputeRun({
      ...runScope,
      runToken: nextRunToken,
    });
  });

  it('should leave a record untouched when its recompute finds nothing stale', async () => {
    const readSupplierUpdatedAt = async () => {
      await waitForAllJobsToFinish();

      return (
        await runGraphqlOperation({
          query: `query FindSupplier($id: UUID!) {
            storedFormulaSupplier(filter: { id: { eq: $id } }) { updatedAt }
          }`,
          variables: { id: secondSupplierId },
        })
      ).storedFormulaSupplier.updatedAt;
    };
    const updatedAtBeforeRecompute = await readSupplierUpdatedAt();

    await getAppProviderByClassName<StoredFormulaFieldDirtyRecordService>(
      'StoredFormulaFieldDirtyRecordService',
    ).markRecordsDirty({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadataId: supplierObjectMetadataId,
      recordIds: [secondSupplierId],
    });

    expect(await readSupplierUpdatedAt()).toBe(updatedAtBeforeRecompute);
  });

  it('should silently backfill the formula and its same-record reader when the expression changes', async () => {
    await waitForAllJobsToFinish();

    const emitEvent = jest.spyOn(
      getAppProviderByClassName<WorkspaceEventEmitter>('WorkspaceEventEmitter'),
      'emitDatabaseBatchEvent',
    );

    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: gadgetCountFieldMetadataId,
        updatePayload: {
          formula: { expression: 'count(gadgets, gadgets.quantity > 0)' },
        },
      },
      gqlFields: 'id',
    });

    expect(await findSupplier(firstSupplierId)).toMatchObject({
      gadgetCount: 1,
      doubledGadgetCount: 2,
    });

    const gadgetsOfFirstSupplier = await findGadgetsOfSupplier(firstSupplierId);

    expect(gadgetsOfFirstSupplier).not.toHaveLength(0);
    expect(gadgetsOfFirstSupplier).toEqual(
      gadgetsOfFirstSupplier.map(() => ({
        supplierGadgetCount: 1,
        supplierDoubledGadgetCount: 2,
      })),
    );

    expect(emitEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        objectMetadataNameSingular: GADGET_NAME_SINGULAR,
        action: DatabaseEventAction.UPDATED,
      }),
    );
    expect(emitEvent).not.toHaveBeenCalledWith(
      expect.objectContaining({
        objectMetadataNameSingular: SUPPLIER_NAME_SINGULAR,
        action: DatabaseEventAction.UPDATED,
      }),
    );
  });

  it('should refresh the lookups of a page that a failed backfill attempt wrote', async () => {
    const { gadgetCount, doubledGadgetCount } =
      await findSupplier(firstSupplierId);

    await global.testDataSource.query(
      `UPDATE "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."_${GADGET_NAME_SINGULAR}"
       SET "supplierGadgetCount" = NULL, "supplierDoubledGadgetCount" = NULL
       WHERE "supplierId" = $1`,
      [firstSupplierId],
    );

    await getAppProviderByClassName<StoredFormulaFieldComputationService>(
      'StoredFormulaFieldComputationService',
    ).recomputeStoredFormulaFieldsOfNextRecords({
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      objectMetadataId: supplierObjectMetadataId,
      formulaFieldMetadataIds: [gadgetCountFieldMetadataId],
      afterRecordId: null,
    });

    const gadgetsOfFirstSupplier = await findGadgetsOfSupplier(firstSupplierId);

    expect(gadgetsOfFirstSupplier).not.toHaveLength(0);
    expect(gadgetsOfFirstSupplier).toEqual(
      gadgetsOfFirstSupplier.map(() => ({
        supplierGadgetCount: gadgetCount,
        supplierDoubledGadgetCount: doubledGadgetCount,
      })),
    );
  });

  it('should backfill a query-time formula once an edit makes it stored', async () => {
    const [{ id: averagePriceFieldMetadataId }] =
      await global.testDataSource.query(
        `SELECT "id" FROM core."fieldMetadata" WHERE "objectMetadataId" = $1 AND "name" = 'averagePrice'`,
        [supplierObjectMetadataId],
      );

    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: averagePriceFieldMetadataId,
        updatePayload: {
          formula: {
            expression: 'count(gadgets, gadgets.quantity > 0)',
            evaluation: 'STORED',
          },
        },
      },
      gqlFields: 'id',
    });

    expect(await findSupplier(firstSupplierId)).toMatchObject({
      averagePrice: 1,
    });
  });

  it('should repair a live write computed with the previous formula expression', async () => {
    const { id: totalFieldId } = await createField({
      objectMetadataId: gadgetObjectMetadataId,
      name: 'total',
      type: FieldMetadataType.NUMBER,
      expression: 'quantity * 2',
      evaluation: 'STORED',
    });
    const gadgetId = await createGadget({ name: 'In flight', quantity: 5 });
    const otherGadgetId = await createGadget({
      name: 'Backfilled',
      quantity: 1,
    });
    const readTotal = async (id: string) =>
      (
        await runGraphqlOperation({
          query: `query FindTotal($id: UUID!) {
          storedFormulaGadget(filter: { id: { eq: $id } }) { total }
        }`,
          variables: { id },
        })
      ).storedFormulaGadget.total;

    await waitForAllJobsToFinish();
    expect(await readTotal(gadgetId)).toBe(10);
    expect(await readTotal(otherGadgetId)).toBe(2);

    const workspaceOrmManager = getAppProviderByClassName<WorkspaceOrmManager>(
      'WorkspaceOrmManager',
    );
    const repositoryPrototype: WorkspaceRepository =
      await workspaceOrmManager.executeInWorkspaceContext(
        () =>
          Object.getPrototypeOf(
            workspaceOrmManager.getRepositoryWithoutPermissionChecks(
              GADGET_NAME_SINGULAR,
            ),
          ),
        buildSystemAuthContext(SEED_APPLE_WORKSPACE_ID),
      );
    const recomputeStoredComputedColumns =
      repositoryPrototype.recomputeStoredComputedColumns;
    let resumeOldWrite!: () => void;
    const canWrite = new Promise<void>((resolve) => {
      resumeOldWrite = resolve;
    });
    // The held run keeps the repository, so the expression, it was started with
    const liveWrite = jest
      .spyOn(repositoryPrototype, 'recomputeStoredComputedColumns')
      .mockImplementationOnce(async function (
        this: WorkspaceRepository,
        parameters,
      ) {
        await canWrite;

        return recomputeStoredComputedColumns.call(this, parameters);
      });

    try {
      await updateGadget({ id: gadgetId, data: { quantity: 2 } });
      await expectEventually(() =>
        expect(liveWrite).toHaveBeenCalledWith(
          expect.objectContaining({ recordIds: [gadgetId] }),
        ),
      );

      await updateOneFieldMetadata({
        expectToFail: false,
        input: {
          idToUpdate: totalFieldId,
          updatePayload: { formula: { expression: 'quantity * 5' } },
        },
        gqlFields: 'id',
      });

      // The other record shows that the backfill ran. This one already holds the new result.
      await expectEventually(async () =>
        expect(await readTotal(otherGadgetId)).toBe(5),
      );
      expect(await readTotal(gadgetId)).toBe(10);
    } finally {
      resumeOldWrite();
    }

    await waitForAllJobsToFinish();
    expect(await readTotal(gadgetId)).toBe(10);
  });
});
