import gql from 'graphql-tag';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { createOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/create-one-object-metadata.util';
import { deleteOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/delete-one-object-metadata.util';
import { updateOneObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/update-one-object-metadata.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { waitForAllJobsToFinish } from 'test/integration/utils/wait-for-all-jobs-to-finish.util';
import { waitForDeferredWorkspaceOperationsOrThrow } from 'test/integration/utils/wait-for-deferred-workspace-operations-or-throw.util';
import {
  type FieldMetadataFormulaEvaluation,
  FieldMetadataType,
} from 'twenty-shared/types';

import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const GADGET_NAME_SINGULAR = 'formulaIndexGadget';

describe('Indexes on formula fields', () => {
  let gadgetObjectMetadataId: string;

  const createFormulaField = async ({
    name,
    expression,
    evaluation,
  }: {
    name: string;
    expression: string;
    evaluation: FieldMetadataFormulaEvaluation;
  }): Promise<string> => {
    const {
      data: {
        createOneField: { id },
      },
    } = await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name,
        label: name,
        type: FieldMetadataType.NUMBER,
        objectMetadataId: gadgetObjectMetadataId,
        isLabelSyncedWithName: false,
        formula: { expression, evaluation },
      },
      gqlFields: 'id',
    });

    return id;
  };

  const updateFormula = ({
    fieldMetadataId,
    formula,
    expectToFail,
  }: {
    fieldMetadataId: string;
    formula: { expression: string; evaluation: FieldMetadataFormulaEvaluation };
    expectToFail: boolean;
  }) =>
    updateOneFieldMetadata({
      expectToFail,
      input: { idToUpdate: fieldMetadataId, updatePayload: { formula } },
      gqlFields: 'id',
    });

  const createIndex = async (
    fieldMetadataId: string,
  ): Promise<{
    index?: { id: string; name: string };
    errors?: unknown[];
  }> => {
    await waitForDeferredWorkspaceOperationsOrThrow();

    const response = await makeMetadataApiRequest({
      query: gql`
        mutation CreateOneIndex($input: CreateOneIndexInput!) {
          createOneIndex(input: $input) {
            id
            name
          }
        }
      `,
      variables: {
        input: {
          index: {
            objectMetadataId: gadgetObjectMetadataId,
            fields: [{ fieldMetadataId }],
          },
        },
      },
    });

    await waitForDeferredWorkspaceOperationsOrThrow();

    return {
      index: response.body.data?.createOneIndex,
      errors: response.body.errors,
    };
  };

  const deleteIndex = async (id: string) => {
    const response = await makeMetadataApiRequest({
      query: gql`
        mutation DeleteOneIndex($input: DeleteOneIndexInput!) {
          deleteOneIndex(input: $input) {
            id
          }
        }
      `,
      variables: { input: { id } },
    });

    expect(response.body.errors).toBeUndefined();
  };

  const findPhysicalIndexDefinition = async (indexName: string) => {
    const rows: { indexdef: string }[] = await global.testDataSource.query(
      `SELECT indexdef FROM pg_indexes WHERE schemaname = $1 AND indexname = $2`,
      [getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID), indexName],
    );

    return rows[0]?.indexdef;
  };

  const findGadgetNamesWhere = async (
    filter: Record<string, { gte: number }>,
  ) => {
    const response = await makeGraphqlApiRequest({
      query: gql`
        query FindGadgets($filter: FormulaIndexGadgetFilterInput) {
          formulaIndexGadgets(filter: $filter) {
            edges {
              node {
                name
              }
            }
          }
        }
      `,
      variables: { filter },
    });

    expect(response.body.errors).toBeUndefined();

    return response.body.data.formulaIndexGadgets.edges
      .map(({ node }: { node: { name: string } }) => node.name)
      .sort();
  };

  beforeAll(async () => {
    const {
      data: {
        createOneObject: { id },
      },
    } = await createOneObjectMetadata({
      expectToFail: false,
      input: {
        nameSingular: GADGET_NAME_SINGULAR,
        namePlural: `${GADGET_NAME_SINGULAR}s`,
        labelSingular: GADGET_NAME_SINGULAR,
        labelPlural: `${GADGET_NAME_SINGULAR}s`,
        icon: 'IconBox',
        isLabelSyncedWithName: false,
      },
    });

    gadgetObjectMetadataId = id;

    await createOneFieldMetadata({
      expectToFail: false,
      input: {
        name: 'price',
        label: 'price',
        type: FieldMetadataType.NUMBER,
        objectMetadataId: gadgetObjectMetadataId,
        isLabelSyncedWithName: false,
      },
      gqlFields: 'id',
    });

    const response = await makeGraphqlApiRequest({
      query: gql`
        mutation {
          createFormulaIndexGadgets(
            data: [{ name: "Cheap", price: 2 }, { name: "Pricey", price: 50 }]
          ) {
            id
          }
        }
      `,
    });

    expect(response.body.errors).toBeUndefined();
  });

  afterAll(async () => {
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

  it.each(['WRITE_TIME', 'STORED'] as const)(
    'should index a %s formula column and keep the index when the formula changes',
    async (evaluation) => {
      const name = `doubled${evaluation === 'STORED' ? 'Stored' : 'OnSave'}`;
      const fieldMetadataId = await createFormulaField({
        name,
        expression: 'price * 2',
        evaluation,
      });

      const { index, errors } = await createIndex(fieldMetadataId);

      expect(errors).toBeUndefined();
      expect(await findPhysicalIndexDefinition(index!.name)).toContain(
        `"${name}"`,
      );

      await waitForAllJobsToFinish();
      expect(await findGadgetNamesWhere({ [name]: { gte: 10 } })).toEqual([
        'Pricey',
      ]);

      await updateFormula({
        fieldMetadataId,
        formula: {
          expression: 'price * 10',
          evaluation: evaluation === 'STORED' ? 'WRITE_TIME' : 'STORED',
        },
        expectToFail: false,
      });
      await waitForAllJobsToFinish();

      expect(await findPhysicalIndexDefinition(index!.name)).toContain(
        `"${name}"`,
      );
      expect(await findGadgetNamesWhere({ [name]: { gte: 10 } })).toEqual([
        'Cheap',
        'Pricey',
      ]);

      await deleteIndex(index!.id);
      expect(await findPhysicalIndexDefinition(index!.name)).toBeUndefined();
    },
  );

  it('should refuse an index on a formula computed on read', async () => {
    const fieldMetadataId = await createFormulaField({
      name: 'doubledOnRead',
      expression: 'price * 2',
      evaluation: 'QUERY_TIME',
    });

    const { index, errors } = await createIndex(fieldMetadataId);

    expect(index).toBeUndefined();
    expect(JSON.stringify(errors)).toContain('INDEX_FIELD_COMPUTED_ON_READ');
  });

  it('should refuse computing an indexed formula on read until its index is deleted', async () => {
    const fieldMetadataId = await createFormulaField({
      name: 'tripled',
      expression: 'price * 3',
      evaluation: 'WRITE_TIME',
    });
    const { index } = await createIndex(fieldMetadataId);

    const { errors } = await updateFormula({
      fieldMetadataId,
      formula: { expression: 'price * 3', evaluation: 'QUERY_TIME' },
      expectToFail: true,
    });

    expect(JSON.stringify(errors)).toContain(
      'Delete the indexes on this formula',
    );

    await deleteIndex(index!.id);
    await updateFormula({
      fieldMetadataId,
      formula: { expression: 'price * 3', evaluation: 'QUERY_TIME' },
      expectToFail: false,
    });
  });
});
