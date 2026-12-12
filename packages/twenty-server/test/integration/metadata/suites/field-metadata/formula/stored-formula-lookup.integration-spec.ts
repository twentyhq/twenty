import gql from 'graphql-tag';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { createRelationBetweenObjects } from 'test/integration/metadata/suites/object-metadata/utils/create-relation-between-objects.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { FieldMetadataType, RelationType } from 'twenty-shared/types';
import { getFieldMetadataFormulaEvaluation } from 'twenty-shared/utils';

import { STORED_FORMULA_FIELD_RECORDS_PER_RUN } from 'src/engine/core-modules/stored-formula-field/constants/stored-formula-field-records-per-run.constant';
import { type RecomputeDirtyStoredFormulaRecordsJob } from 'src/engine/core-modules/stored-formula-field/jobs/recompute-dirty-stored-formula-records.job';
import { type StoredFormulaFieldDirtyRecordService } from 'src/engine/core-modules/stored-formula-field/services/stored-formula-field-dirty-record.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

const GADGET_TABLE = `"${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."_lookupFormulaGadget"`;
const SUPPLIER_TABLE = `"${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."_lookupFormulaSupplier"`;
// More than two runs' worth, so the records pointing to one parent are resolved over several runs
const MANY_GADGET_COUNT = STORED_FORMULA_FIELD_RECORDS_PER_RUN * 2 + 1000;

describe('Stored formula fields reading a to-one lookup', () => {
  let regionObjectMetadataId: string;
  let supplierObjectMetadataId: string;
  let gadgetObjectMetadataId: string;
  let northRegionId: string;
  let southRegionId: string;
  let supplierId: string;
  let regionWeightedCountFieldMetadataId: string;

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

  const createObject = async (nameSingular: string): Promise<string> =>
    (
      await createOneObjectMetadata({
        expectToFail: false,
        input: {
          nameSingular,
          namePlural: `${nameSingular}s`,
          labelSingular: nameSingular,
          labelPlural: `${nameSingular}s`,
          icon: 'IconBox',
          isLabelSyncedWithName: false,
        },
      })
    ).data.createOneObject.id;

  const createRegion = async (rate: number): Promise<string> =>
    (
      await runGraphqlOperation({
        query: `mutation CreateRegion($data: LookupFormulaRegionCreateInput!) {
          createLookupFormulaRegion(data: $data) { id }
        }`,
        variables: { data: { rate } },
      })
    ).createLookupFormulaRegion.id;

  const updateRecord = ({
    objectName,
    id,
    data,
  }: {
    objectName: 'LookupFormulaRegion' | 'LookupFormulaSupplier';
    id: string;
    data: Record<string, unknown>;
  }) =>
    runGraphqlOperation({
      query: `mutation Update($id: UUID!, $data: ${objectName}UpdateInput!) {
        update${objectName}(id: $id, data: $data) { id }
      }`,
      variables: { id, data },
    });

  const findRegionWeightedCount = async (): Promise<number | null> => {
    await waitForAllJobsToFinish();

    return (
      await runGraphqlOperation({
        query: `query FindSupplier($id: UUID!) {
          lookupFormulaSupplier(filter: { id: { eq: $id } }) { regionWeightedCount }
        }`,
        variables: { id: supplierId },
      })
    ).lookupFormulaSupplier.regionWeightedCount;
  };

  beforeAll(async () => {
    regionObjectMetadataId = await createObject('lookupFormulaRegion');
    supplierObjectMetadataId = await createObject('lookupFormulaSupplier');
    gadgetObjectMetadataId = await createObject('lookupFormulaGadget');

    await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'rate',
        label: 'rate',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: regionObjectMetadataId,
        isLabelSyncedWithName: false,
      },
    });
    await createRelationBetweenObjects({
      objectMetadataId: supplierObjectMetadataId,
      targetObjectMetadataId: regionObjectMetadataId,
      type: FieldMetadataType.RELATION,
      relationType: RelationType.MANY_TO_ONE,
      name: 'region',
      label: 'Region',
      targetFieldLabel: 'Suppliers',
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

    northRegionId = await createRegion(3);
    southRegionId = await createRegion(1);
    supplierId = (
      await runGraphqlOperation({
        query: `mutation CreateSupplier($data: LookupFormulaSupplierCreateInput!) {
          createLookupFormulaSupplier(data: $data) { id }
        }`,
        variables: { data: { name: 'Acme', regionId: northRegionId } },
      })
    ).createLookupFormulaSupplier.id;

    for (const name of ['Widget', 'Sprocket']) {
      await runGraphqlOperation({
        query: `mutation CreateGadget($data: LookupFormulaGadgetCreateInput!) {
          createLookupFormulaGadget(data: $data) { id }
        }`,
        variables: { data: { name, supplierId } },
      });
    }

    const {
      data: { createOneField },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'regionWeightedCount',
        label: 'regionWeightedCount',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: supplierObjectMetadataId,
        isLabelSyncedWithName: false,
        formula: {
          expression: 'count(gadgets) * region.rate',
          evaluation: 'STORED',
        },
      },
      gqlFields: 'id formula',
    });

    expect(getFieldMetadataFormulaEvaluation(createOneField)).toBe('STORED');

    regionWeightedCountFieldMetadataId = createOneField.id;
  });

  afterAll(async () => {
    for (const objectMetadataId of [
      gadgetObjectMetadataId,
      supplierObjectMetadataId,
      regionObjectMetadataId,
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

  it('should backfill a stored formula reading the looked-up record', async () => {
    expect(await findRegionWeightedCount()).toBe(6);
  });

  it('should recompute when a field of the looked-up record changes', async () => {
    await updateRecord({
      objectName: 'LookupFormulaRegion',
      id: northRegionId,
      data: { rate: 5 },
    });

    expect(await findRegionWeightedCount()).toBe(10);
  });

  it('should recompute when the record points to another looked-up record', async () => {
    await updateRecord({
      objectName: 'LookupFormulaSupplier',
      id: supplierId,
      data: { regionId: southRegionId },
    });

    expect(await findRegionWeightedCount()).toBe(2);
  });

  it('should read a deleted looked-up record as empty, and read it again once restored', async () => {
    await runGraphqlOperation({
      query: `mutation { deleteLookupFormulaRegion(id: "${southRegionId}") { id } }`,
    });

    // An empty number counts as 0 in a formula
    expect(await findRegionWeightedCount()).toBe(0);

    await runGraphqlOperation({
      query: `mutation { restoreLookupFormulaRegion(id: "${southRegionId}") { id } }`,
    });

    expect(await findRegionWeightedCount()).toBe(2);
  });

  it('should recompute the stored formulas reading a stored formula whose expression changes', async () => {
    await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'supplierWeight',
        label: 'supplierWeight',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: gadgetObjectMetadataId,
        isLabelSyncedWithName: false,
        formula: {
          expression: 'supplier.regionWeightedCount',
          evaluation: 'STORED',
        },
      },
      gqlFields: 'id',
    });
    await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'supplierWeightTotal',
        label: 'supplierWeightTotal',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: regionObjectMetadataId,
        isLabelSyncedWithName: false,
        formula: {
          expression: 'sum(suppliers.regionWeightedCount)',
          evaluation: 'STORED',
        },
      },
      gqlFields: 'id',
    });

    const findDependentValues = async () => {
      await waitForAllJobsToFinish();

      const { lookupFormulaGadgets, lookupFormulaRegion } =
        await runGraphqlOperation({
          query: `query FindDependents($regionId: UUID!) {
            lookupFormulaGadgets { edges { node { supplierWeight } } }
            lookupFormulaRegion(filter: { id: { eq: $regionId } }) { supplierWeightTotal }
          }`,
          variables: { regionId: southRegionId },
        });

      return {
        supplierWeights: lookupFormulaGadgets.edges.map(
          ({ node }: { node: { supplierWeight: number | null } }) =>
            node.supplierWeight,
        ),
        supplierWeightTotal: lookupFormulaRegion.supplierWeightTotal,
      };
    };

    expect(await findDependentValues()).toEqual({
      supplierWeights: [2, 2],
      supplierWeightTotal: 2,
    });

    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: regionWeightedCountFieldMetadataId,
        updatePayload: {
          formula: { expression: 'count(gadgets) * region.rate * 10' },
        },
      },
      gqlFields: 'id',
    });

    expect(await findDependentValues()).toEqual({
      supplierWeights: [20, 20],
      supplierWeightTotal: 20,
    });
  });

  describe('with many records pointing to the looked-up record', () => {
    const countGadgetsBySupplierWeight = async (): Promise<
      Record<string, number>
    > => {
      const rows: { supplierWeight: number | null; count: number }[] =
        await global.testDataSource.query(
          `SELECT "supplierWeight", COUNT(*)::int AS "count" FROM ${GADGET_TABLE}
           WHERE "supplierId" = $1 AND "deletedAt" IS NULL GROUP BY "supplierWeight"`,
          [supplierId],
        );

      return Object.fromEntries(
        rows.map(({ supplierWeight, count }) => [
          String(supplierWeight),
          count,
        ]),
      );
    };

    beforeAll(async () => {
      await global.testDataSource.query(
        `INSERT INTO ${GADGET_TABLE} ("id", "supplierId")
         SELECT gen_random_uuid(), $1 FROM generate_series(1, $2)`,
        [supplierId, MANY_GADGET_COUNT],
      );
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should recompute every record pointing to a changed record, over several runs', async () => {
      await updateRecord({
        objectName: 'LookupFormulaRegion',
        id: southRegionId,
        data: { rate: 2 },
      });
      await waitForAllJobsToFinish();

      const [{ regionWeightedCount }] = await global.testDataSource.query(
        `SELECT "regionWeightedCount" FROM ${SUPPLIER_TABLE} WHERE "id" = $1`,
        [supplierId],
      );

      expect(regionWeightedCount).toBe((MANY_GADGET_COUNT + 2) * 2 * 10);
      expect(await countGadgetsBySupplierWeight()).toEqual({
        [String(regionWeightedCount)]: MANY_GADGET_COUNT + 2,
      });
    });

    it('should resolve again from the start a record marked while its readers are being resolved', async () => {
      const dirtyRecordService =
        getAppProviderByClassName<StoredFormulaFieldDirtyRecordService>(
          'StoredFormulaFieldDirtyRecordService',
        );
      const recomputeJob =
        getAppProviderByClassName<RecomputeDirtyStoredFormulaRecordsJob>(
          'RecomputeDirtyStoredFormulaRecordsJob',
        );
      const jobData = {
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        objectMetadataId: gadgetObjectMetadataId,
      };
      const markSupplierChanged = async (regionWeightedCount: number) => {
        await global.testDataSource.query(
          `UPDATE ${SUPPLIER_TABLE} SET "regionWeightedCount" = $2 WHERE "id" = $1`,
          [supplierId, regionWeightedCount],
        );
        await dirtyRecordService.markParentRecordsStale({
          ...jobData,
          joinColumnName: 'supplierId',
          parentRecordIds: [supplierId],
        });
      };

      await waitForAllJobsToFinish();

      // Keeps the worker from racing the runs driven by hand below
      const scheduleRecompute = jest
        .spyOn(dirtyRecordService, 'scheduleRecompute')
        .mockResolvedValue(undefined);

      await markSupplierChanged(111);
      await recomputeJob.handle(jobData);

      expect(await countGadgetsBySupplierWeight()).toMatchObject({
        '111': STORED_FORMULA_FIELD_RECORDS_PER_RUN,
      });

      await markSupplierChanged(222);
      scheduleRecompute.mockRestore();
      await dirtyRecordService.scheduleRecompute({
        ...jobData,
        shouldRunAtOnce: true,
      });
      await waitForAllJobsToFinish();

      expect(await countGadgetsBySupplierWeight()).toEqual({
        '222': MANY_GADGET_COUNT + 2,
      });
    });
  });
});
