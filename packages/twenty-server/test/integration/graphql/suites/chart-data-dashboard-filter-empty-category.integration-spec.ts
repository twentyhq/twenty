import gql from 'graphql-tag';
import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { deleteManyOperationFactory } from 'test/integration/graphql/utils/delete-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { findManyObjectMetadata } from 'test/integration/metadata/suites/object-metadata/utils/find-many-object-metadata.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { AggregateOperations, ViewFilterOperand } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

type ChartObjectMetadata = {
  id: string;
  nameSingular: string;
  fieldsList: { id: string; name: string }[];
};

describe('Dashboard date filters on pie charts that hide empty categories', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  const companyWithCityId = v4();
  const companyWithoutCityId = v4();
  const opportunityIds = [v4(), v4(), v4(), v4()];
  const recordNamePrefix = `filtered-pie-${v4()}`;
  const companyWithCityName = `${recordNamePrefix} with city`;
  const companyWithoutCityName = `${recordNamePrefix} without city`;
  const dateInRange = '2026-12-15T12:00:00.000Z';
  let objects: ChartObjectMetadata[];

  beforeAll(async () => {
    const metadata = await findManyObjectMetadata<ChartObjectMetadata>({
      input: { filter: {}, paging: { first: 100 } },
      gqlFields: 'id nameSingular fieldsList { id name }',
    });

    expect(metadata.errors).toBeUndefined();
    objects = metadata.objects;

    const companies = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        data: [
          {
            id: companyWithCityId,
            name: companyWithCityName,
            createdAt: dateInRange,
            address: { addressCity: 'Paris' },
            workPolicy: ['HYBRID', 'ON_SITE'],
          },
          {
            id: companyWithoutCityId,
            name: companyWithoutCityName,
            createdAt: dateInRange,
            address: { addressPostcode: '75001' },
          },
        ],
      }),
    );

    expect(companies.body.errors).toBeUndefined();

    // The API stores an empty multi-select as null, so seed a stored empty array directly.
    await global.testDataSource.query(
      `UPDATE "${getWorkspaceSchemaName(SEED_APPLE_WORKSPACE_ID)}"."company" SET "workPolicy" = '{}' WHERE "id" = $1`,
      [companyWithoutCityId],
    );

    const opportunities = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'opportunity',
        objectMetadataPluralName: 'opportunities',
        gqlFields: 'id',
        data: [
          { companyId: companyWithCityId, closeDate: dateInRange },
          { companyId: companyWithoutCityId, closeDate: dateInRange },
          { companyId: null, closeDate: dateInRange },
          {
            companyId: companyWithCityId,
            closeDate: '2026-11-15T12:00:00.000Z',
          },
        ].map((record, index) => ({
          ...record,
          id: opportunityIds[index],
          name: `${recordNamePrefix} opportunity ${index}`,
        })),
      }),
    );

    expect(opportunities.body.errors).toBeUndefined();
  });

  afterAll(async () => {
    await makeGraphqlApiRequest(
      deleteManyOperationFactory({
        objectMetadataSingularName: 'opportunity',
        objectMetadataPluralName: 'opportunities',
        gqlFields: 'id',
        filter: { id: { in: opportunityIds } },
      }),
    );
    await makeGraphqlApiRequest(
      deleteManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        filter: { id: { in: [companyWithCityId, companyWithoutCityId] } },
      }),
    );
  });

  it.each([
    {
      objectName: 'company',
      groupByField: 'address',
      groupBySubFieldName: 'addressCity',
      expectedSliceLabels: ['Paris'],
      expectedTotal: '1',
    },
    {
      objectName: 'opportunity',
      groupByField: 'company',
      groupBySubFieldName: undefined,
      expectedSliceLabels: [companyWithCityName, companyWithoutCityName],
      expectedTotal: '2',
    },
    {
      objectName: 'opportunity',
      groupByField: 'company',
      groupBySubFieldName: 'address.addressCity',
      expectedSliceLabels: ['Paris'],
      expectedTotal: '1',
    },
    {
      objectName: 'company',
      groupByField: 'workPolicy',
      groupBySubFieldName: undefined,
      expectedSliceLabels: ['Hybrid', 'On-Site'],
      expectedTotal: '1',
    },
  ])(
    'returns slices and the total when grouping $objectName by $groupByField ($groupBySubFieldName)',
    async ({
      objectName,
      groupByField,
      groupBySubFieldName,
      expectedSliceLabels,
      expectedTotal,
    }) => {
      const object = objects.find(
        ({ nameSingular }) => nameSingular === objectName,
      );

      jestExpectToBeDefined(object);

      const findFieldId = (fieldName: string) => {
        const field = object.fieldsList.find(({ name }) => name === fieldName);

        jestExpectToBeDefined(field);

        return field.id;
      };
      const chartFilterGroupId = v4();
      const configuration = {
        configurationType: WidgetConfigurationType.PIE_CHART as const,
        aggregateFieldMetadataId: findFieldId('id'),
        aggregateOperation: AggregateOperations.COUNT,
        groupByFieldMetadataId: findFieldId(groupByField),
        groupBySubFieldName,
        hideEmptyCategory: true,
        splitMultiValueFields: true,
        filter: {
          recordFilters: [
            {
              id: v4(),
              fieldMetadataId: findFieldId('name'),
              operand: ViewFilterOperand.CONTAINS,
              value: recordNamePrefix,
              recordFilterGroupId: chartFilterGroupId,
            },
          ],
          recordFilterGroups: [
            { id: chartFilterGroupId, logicalOperator: 'AND' },
          ],
        },
      };
      const widget = {
        ...fixture.getOpportunityWidget(),
        objectMetadataId: object.id,
        configuration,
      };
      const filter = fixture.buildDateFilter();
      const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
        input: {
          ...fixture.getLayoutInput(widget),
          filters: [
            {
              ...filter,
              bindings: [
                {
                  pageLayoutWidgetId: widget.id,
                  fieldMetadataId: findFieldId(
                    objectName === 'company' ? 'createdAt' : 'closeDate',
                  ),
                },
              ],
            },
          ],
        },
      });

      expect(errors).toBeUndefined();

      const response = await makeMetadataApiRequest({
        query: gql`
          query ChartData($input: PieChartDataInput!) {
            pieChartData(input: $input) {
              data {
                key
                value
              }
              centerMetricRawValue
            }
          }
        `,
        variables: {
          input: {
            objectMetadataId: object.id,
            configuration: { ...configuration, filter: undefined },
            widgetId: widget.id,
            pageFilterValues: [
              {
                pageLayoutFilterId: filter.id,
                operand: ViewFilterOperand.IS_AFTER,
                value: '2026-12-01',
              },
            ],
          },
        },
      });

      expect(response.body.errors).toBeUndefined();
      expect(response.body.data.pieChartData.centerMetricRawValue).toBe(
        expectedTotal,
      );
      expect(response.body.data.pieChartData.data).toHaveLength(
        expectedSliceLabels.length,
      );
      expect(response.body.data.pieChartData.data).toEqual(
        expect.arrayContaining(
          expectedSliceLabels.map((key) => ({ key, value: 1 })),
        ),
      );
    },
  );
});
