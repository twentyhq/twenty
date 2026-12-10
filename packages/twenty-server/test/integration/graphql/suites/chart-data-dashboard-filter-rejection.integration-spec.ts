import gql from 'graphql-tag';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import { AggregateOperations, ViewFilterOperand } from 'twenty-shared/types';
import { v4 } from 'uuid';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

type PieChartDataRequestInput = {
  objectMetadataId: string;
  widgetId?: string;
  pageFilterValues: {
    pageLayoutFilterId: string;
    operand: ViewFilterOperand;
    value: string;
  }[];
};

describe('Dashboard date filter values rejected by chart data', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  it.each<{
    title: string;
    changeInput: (input: PieChartDataRequestInput) => PieChartDataRequestInput;
    expectedCode: string;
    expectedMessage: string;
  }>([
    {
      title: 'values sent without a chart widget',
      changeInput: (input) => ({ ...input, widgetId: undefined }),
      expectedCode: 'BAD_USER_INPUT',
      expectedMessage: 'Dashboard filter values require a chart widget ID',
    },
    {
      title: 'a chart widget that does not exist',
      changeInput: (input) => ({ ...input, widgetId: v4() }),
      expectedCode: 'NOT_FOUND',
      expectedMessage: 'Chart widget was not found',
    },
    {
      title: 'a saved chart on another object',
      changeInput: (input) => ({
        ...input,
        objectMetadataId: fixture.task.objectMetadataId,
      }),
      expectedCode: 'BAD_USER_INPUT',
      expectedMessage: 'Dashboard filter values require a matching saved chart',
    },
    {
      title: 'a value that is not a date',
      changeInput: (input) => ({
        ...input,
        pageFilterValues: input.pageFilterValues.map((pageFilterValue) => ({
          ...pageFilterValue,
          value: 'not-a-date',
        })),
      }),
      expectedCode: 'BAD_USER_INPUT',
      expectedMessage: 'Invalid dashboard date filter value',
    },
  ])(
    'rejects $title',
    async ({ changeInput, expectedCode, expectedMessage }) => {
      const filter = fixture.buildDateFilter();
      const configuration = {
        configurationType: WidgetConfigurationType.PIE_CHART as const,
        aggregateFieldMetadataId: fixture.opportunity.countFieldMetadataId,
        aggregateOperation: AggregateOperations.COUNT,
        groupByFieldMetadataId: fixture.opportunity.textFieldMetadataId,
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
                  fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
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
            }
          }
        `,
        variables: {
          input: {
            configuration,
            ...changeInput({
              objectMetadataId: fixture.opportunity.objectMetadataId,
              widgetId: widget.id,
              pageFilterValues: [
                {
                  pageLayoutFilterId: filter.id,
                  operand: ViewFilterOperand.IS_AFTER,
                  value: '2026-12-01',
                },
              ],
            }),
          },
        },
      });

      expect(response.body.errors?.[0]?.extensions?.code).toBe(expectedCode);
      expect(response.body.errors?.[0]?.message).toBe(expectedMessage);
    },
  );
});
