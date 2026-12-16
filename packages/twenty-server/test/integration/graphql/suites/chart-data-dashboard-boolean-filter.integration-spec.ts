import gql from 'graphql-tag';
import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { deleteManyOperationFactory } from 'test/integration/graphql/utils/delete-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { AggregateOperations, ViewFilterOperand } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

describe('Dashboard boolean filters on chart data', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  const recordIds = [v4(), v4()];
  const chartFilterValue = `boolean-chart-filter-${v4()}`;
  const sponsoring = `${chartFilterValue} Sponsoring`;
  const notSponsoring = `${chartFilterValue} Not sponsoring`;

  beforeAll(async () => {
    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        data: [
          { id: recordIds[0], name: sponsoring, visaSponsorship: true },
          { id: recordIds[1], name: notSponsoring, visaSponsorship: false },
        ],
        upsert: true,
      }),
    );

    expect(response.body.errors).toBeUndefined();
  });

  afterAll(async () => {
    await makeGraphqlApiRequest(
      deleteManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        filter: { id: { in: recordIds } },
      }),
    );
  });

  const queryCountsByName = async (value: string) => {
    const filter = fixture.buildBooleanFilter();
    const chartFilterGroupId = v4();
    const configuration = {
      configurationType: WidgetConfigurationType.PIE_CHART as const,
      aggregateFieldMetadataId: fixture.company.countFieldMetadataId,
      aggregateOperation: AggregateOperations.COUNT,
      groupByFieldMetadataId: fixture.company.textFieldMetadataId,
      filter: {
        recordFilters: [
          {
            id: v4(),
            fieldMetadataId: fixture.company.textFieldMetadataId,
            operand: ViewFilterOperand.CONTAINS,
            value: chartFilterValue,
            recordFilterGroupId: chartFilterGroupId,
          },
        ],
        recordFilterGroups: [
          { id: chartFilterGroupId, logicalOperator: 'AND' },
        ],
      },
    };
    const widget = { ...fixture.getCompanyWidget(), configuration };

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [
          {
            ...filter,
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.company.findFieldId('visaSponsorship'),
              },
            ],
          },
        ],
      },
    });

    expect(errors).toBeUndefined();

    return makeMetadataApiRequest({
      query: gql`
        query ChartData($input: PieChartDataInput!) {
          pieChartData(input: $input) {
            data {
              key
              value
            }
          }
        }
      `,
      variables: {
        input: {
          objectMetadataId: fixture.company.objectMetadataId,
          configuration,
          widgetId: widget.id,
          pageFilterValues: [
            {
              pageLayoutFilterId: filter.id,
              operand: ViewFilterOperand.IS,
              value,
            },
          ],
        },
      },
    });
  };

  it.each([
    ['true', sponsoring],
    ['false', notSponsoring],
  ])('counts records whose field is %s', async (value, expectedName) => {
    const response = await queryCountsByName(value);

    expect(response.body.errors).toBeUndefined();

    const data: { key: string; value: number }[] =
      response.body.data.pieChartData.data;

    expect(
      Object.fromEntries(data.map(({ key, value }) => [key, value])),
    ).toEqual({ [expectedName]: 1 });
  });

  it('rejects a value that is neither true nor false', async () => {
    const response = await queryCountsByName('yes');

    expect(response.body.errors?.[0]?.message).toBe(
      'Invalid dashboard filter value',
    );
  });
});
