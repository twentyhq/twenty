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

describe('Dashboard text filters on chart data', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  const recordIds = [v4(), v4()];
  const chartFilterValue = `text-chart-filter-${v4()}`;
  const acme = `${chartFilterValue} Acme`;
  const globex = `${chartFilterValue} Globex`;

  beforeAll(async () => {
    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'opportunity',
        objectMetadataPluralName: 'opportunities',
        gqlFields: 'id',
        data: [
          { id: recordIds[0], name: acme },
          { id: recordIds[1], name: globex },
        ],
        upsert: true,
      }),
    );

    expect(response.body.errors).toBeUndefined();
  });

  afterAll(async () => {
    await makeGraphqlApiRequest(
      deleteManyOperationFactory({
        objectMetadataSingularName: 'opportunity',
        objectMetadataPluralName: 'opportunities',
        gqlFields: 'id',
        filter: { id: { in: recordIds } },
      }),
    );
  });

  const queryCountsByName = async ({
    operand,
    value,
  }: {
    operand: ViewFilterOperand;
    value: string;
  }) => {
    const filter = fixture.buildTextFilter();
    const chartFilterGroupId = v4();
    const configuration = {
      configurationType: WidgetConfigurationType.PIE_CHART as const,
      aggregateFieldMetadataId: fixture.opportunity.countFieldMetadataId,
      aggregateOperation: AggregateOperations.COUNT,
      groupByFieldMetadataId: fixture.opportunity.textFieldMetadataId,
      filter: {
        recordFilters: [
          {
            id: v4(),
            fieldMetadataId: fixture.opportunity.textFieldMetadataId,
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
    const widget = { ...fixture.getOpportunityWidget(), configuration };

    const { errors } = await updateOnePageLayoutWithTabsAndWidgets({
      input: {
        ...fixture.getLayoutInput(widget),
        filters: [
          {
            ...filter,
            bindings: [
              {
                pageLayoutWidgetId: widget.id,
                fieldMetadataId: fixture.opportunity.textFieldMetadataId,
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
          objectMetadataId: fixture.opportunity.objectMetadataId,
          configuration,
          widgetId: widget.id,
          pageFilterValues: [{ pageLayoutFilterId: filter.id, operand, value }],
        },
      },
    });
  };

  it('counts records whose name contains the value, ignoring case', async () => {
    const response = await queryCountsByName({
      operand: ViewFilterOperand.CONTAINS,
      value: 'acme',
    });

    expect(response.body.errors).toBeUndefined();

    const data: { key: string; value: number }[] =
      response.body.data.pieChartData.data;

    expect(
      Object.fromEntries(data.map(({ key, value }) => [key, value])),
    ).toEqual({ [acme]: 1 });
  });

  it('rejects an operand text filters do not offer', async () => {
    const response = await queryCountsByName({
      operand: ViewFilterOperand.IS,
      value: acme,
    });

    expect(response.body.errors?.[0]?.message).toBe(
      'Invalid dashboard filter value',
    );
  });
});
