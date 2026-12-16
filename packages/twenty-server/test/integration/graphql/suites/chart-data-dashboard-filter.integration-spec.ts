import gql from 'graphql-tag';
import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { deleteManyOperationFactory } from 'test/integration/graphql/utils/delete-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import {
  AggregateOperations,
  ObjectRecordGroupByDateGranularity,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { BarChartLayout } from 'src/engine/metadata-modules/page-layout-widget/enums/bar-chart-layout.enum';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

describe('Dashboard date filters on chart data', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  const recordIds = [v4(), v4(), v4()];
  const chartFilterValue = `chart-filter-${v4()}`;
  const matchingName = `${chartFilterValue} in December`;

  beforeAll(async () => {
    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'opportunity',
        objectMetadataPluralName: 'opportunities',
        gqlFields: 'id',
        data: [
          {
            id: recordIds[0],
            name: matchingName,
            closeDate: '2026-12-01T05:01:00.000Z',
          },
          {
            id: recordIds[1],
            name: `${chartFilterValue} before local midnight`,
            closeDate: '2026-12-01T04:59:00.000Z',
          },
          {
            id: recordIds[2],
            name: 'Fails the chart name filter',
            closeDate: '2026-12-15T12:00:00.000Z',
          },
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

  it.each([
    {
      queryName: 'barChartData',
      inputType: 'BarChartDataInput',
      configurationType: WidgetConfigurationType.BAR_CHART,
      fields: 'data',
      expected: {
        data: [expect.objectContaining({ name: matchingName, id: 1 })],
      },
    },
    {
      queryName: 'lineChartData',
      inputType: 'LineChartDataInput',
      configurationType: WidgetConfigurationType.LINE_CHART,
      fields: 'series { data { x y } }',
      expected: { series: [{ data: [{ x: matchingName, y: 1 }] }] },
    },
    {
      queryName: 'pieChartData',
      inputType: 'PieChartDataInput',
      configurationType: WidgetConfigurationType.PIE_CHART,
      fields: 'data { key value } centerMetricRawValue',
      expected: {
        data: [{ key: matchingName, value: 1 }],
        centerMetricRawValue: '1',
      },
    },
  ] as const)(
    '$queryName counts only records that match both filters',
    async ({ queryName, inputType, configurationType, fields, expected }) => {
      const filter = fixture.buildDateFilter();
      const chartFilterGroupId = v4();
      const chartSettings = {
        aggregateFieldMetadataId: fixture.opportunity.countFieldMetadataId,
        aggregateOperation: AggregateOperations.COUNT,
        timezone: 'America/New_York',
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
      const chartConfigurations = {
        [WidgetConfigurationType.BAR_CHART]: {
          ...chartSettings,
          configurationType: WidgetConfigurationType.BAR_CHART as const,
          layout: BarChartLayout.VERTICAL,
          primaryAxisGroupByFieldMetadataId:
            fixture.opportunity.textFieldMetadataId,
        },
        [WidgetConfigurationType.LINE_CHART]: {
          ...chartSettings,
          configurationType: WidgetConfigurationType.LINE_CHART as const,
          primaryAxisGroupByFieldMetadataId:
            fixture.opportunity.textFieldMetadataId,
        },
        [WidgetConfigurationType.PIE_CHART]: {
          ...chartSettings,
          configurationType: WidgetConfigurationType.PIE_CHART as const,
          groupByFieldMetadataId: fixture.opportunity.textFieldMetadataId,
        },
      };
      const configuration = chartConfigurations[configurationType];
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
        query ChartData($input: ${inputType}!) {
          ${queryName}(input: $input) {
            ${fields}
          }
        }
      `,
        variables: {
          input: {
            objectMetadataId: fixture.opportunity.objectMetadataId,
            configuration,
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
      expect(response.body.data[queryName]).toEqual(expected);
    },
  );

  it('uses the request time zone for both the dashboard date cutoff and the day buckets', async () => {
    const filter = fixture.buildDateFilter();
    const chartFilterGroupId = v4();
    const configuration = {
      configurationType: WidgetConfigurationType.PIE_CHART as const,
      aggregateFieldMetadataId: fixture.opportunity.countFieldMetadataId,
      aggregateOperation: AggregateOperations.COUNT,
      groupByFieldMetadataId: fixture.opportunity.dateFieldMetadataId,
      dateGranularity: ObjectRecordGroupByDateGranularity.DAY,
      timezone: 'America/New_York',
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
                fieldMetadataId: fixture.opportunity.dateFieldMetadataId,
              },
            ],
          },
        ],
      },
    });

    expect(errors).toBeUndefined();

    const pageFilterValues = [
      {
        pageLayoutFilterId: filter.id,
        operand: ViewFilterOperand.IS_AFTER,
        value: '2026-12-01',
      },
    ];
    const getDayBuckets = async ({
      timeZone,
      shouldApplyPageFilter,
    }: {
      timeZone: string;
      shouldApplyPageFilter: boolean;
    }) => {
      const response = await makeMetadataApiRequest({
        query: gql`
          query ChartData($input: PieChartDataInput!) {
            pieChartData(input: $input) {
              data {
                key
                value
              }
              formattedToRawLookup
            }
          }
        `,
        variables: {
          input: {
            objectMetadataId: fixture.opportunity.objectMetadataId,
            configuration: { ...configuration, timezone: timeZone },
            widgetId: widget.id,
            pageFilterValues: shouldApplyPageFilter ? pageFilterValues : [],
          },
        },
      });

      expect(response.body.errors).toBeUndefined();

      const {
        data,
        formattedToRawLookup,
      }: {
        data: { key: string; value: number }[];
        formattedToRawLookup: Record<string, string>;
      } = response.body.data.pieChartData;

      return Object.fromEntries(
        data.map(({ key, value }) => [formattedToRawLookup[key], value]),
      );
    };

    await expect(
      getDayBuckets({ timeZone: 'Asia/Kolkata', shouldApplyPageFilter: true }),
    ).resolves.toEqual({
      '2026-12-01': 2,
    });
    await expect(
      getDayBuckets({
        timeZone: 'America/New_York',
        shouldApplyPageFilter: true,
      }),
    ).resolves.toEqual({
      '2026-12-01': 1,
    });
    await expect(
      getDayBuckets({
        timeZone: 'America/New_York',
        shouldApplyPageFilter: false,
      }),
    ).resolves.toEqual({
      '2026-11-30': 1,
      '2026-12-01': 1,
    });
  });
});
