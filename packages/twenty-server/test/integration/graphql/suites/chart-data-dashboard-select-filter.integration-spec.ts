import gql from 'graphql-tag';
import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { deleteManyOperationFactory } from 'test/integration/graphql/utils/delete-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { createOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/create-one-field-metadata.util';
import { deleteOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/delete-one-field-metadata.util';
import { updateOneFieldMetadata } from 'test/integration/metadata/suites/field-metadata/utils/update-one-field-metadata.util';
import { setupPageLayoutFilterBindingTestFixture } from 'test/integration/metadata/suites/page-layout/utils/setup-page-layout-filter-binding-test-fixture.util';
import { updateOnePageLayoutWithTabsAndWidgets } from 'test/integration/metadata/suites/page-layout/utils/update-one-page-layout-with-tabs-and-widgets.util';
import { makeMetadataApiRequest } from 'test/integration/metadata/suites/utils/make-metadata-api-request.util';
import {
  AggregateOperations,
  FieldMetadataType,
  ViewFilterOperand,
} from 'twenty-shared/types';
import { v4 } from 'uuid';

import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';

describe('Dashboard select filters on chart data', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  const recordIds = [v4(), v4(), v4()];
  const chartFilterValue = `select-chart-filter-${v4()}`;
  const proposalByEmail = `${chartFilterValue} proposal by email`;
  const proposalByPhone = `${chartFilterValue} proposal by phone`;
  const customerByEmail = `${chartFilterValue} customer by email`;

  let multiSelectFieldMetadataId: string;

  beforeAll(async () => {
    const { data, errors } = await createOneFieldMetadata({
      input: {
        objectMetadataId: fixture.opportunity.objectMetadataId,
        type: FieldMetadataType.MULTI_SELECT,
        name: 'dashboardChartChannels',
        label: 'Dashboard chart channels',
        isLabelSyncedWithName: false,
        options: [
          { label: 'Email', value: 'EMAIL', color: 'blue', position: 0 },
          { label: 'Phone', value: 'PHONE', color: 'green', position: 1 },
        ],
      },
      gqlFields: 'id',
    });

    expect(errors).toBeUndefined();

    multiSelectFieldMetadataId = data.createOneField.id;

    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'opportunity',
        objectMetadataPluralName: 'opportunities',
        gqlFields: 'id',
        data: [
          {
            id: recordIds[0],
            name: proposalByEmail,
            stage: 'PROPOSAL',
            dashboardChartChannels: ['EMAIL'],
          },
          {
            id: recordIds[1],
            name: proposalByPhone,
            stage: 'PROPOSAL',
            dashboardChartChannels: ['PHONE'],
          },
          {
            id: recordIds[2],
            name: customerByEmail,
            stage: 'CUSTOMER',
            dashboardChartChannels: ['EMAIL', 'PHONE'],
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
    await updateOneFieldMetadata({
      expectToFail: false,
      input: {
        idToUpdate: multiSelectFieldMetadataId,
        updatePayload: { isActive: false },
      },
    });
    await deleteOneFieldMetadata({
      expectToFail: false,
      input: { idToDelete: multiSelectFieldMetadataId },
    });
  });

  const getCountsByName = async ({
    getBoundFieldMetadataId,
    operand,
    options,
  }: {
    getBoundFieldMetadataId: () => string;
    operand: ViewFilterOperand;
    options: string[];
  }) => {
    const filter = fixture.buildSelectFilter(
      fixture.opportunity.selectFieldMetadataId,
    );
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
                fieldMetadataId: getBoundFieldMetadataId(),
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
          objectMetadataId: fixture.opportunity.objectMetadataId,
          configuration,
          widgetId: widget.id,
          pageFilterValues: [
            {
              pageLayoutFilterId: filter.id,
              operand,
              value: JSON.stringify(options),
            },
          ],
        },
      },
    });

    expect(response.body.errors).toBeUndefined();

    const data: { key: string; value: number }[] =
      response.body.data.pieChartData.data;

    return Object.fromEntries(data.map(({ key, value }) => [key, value]));
  };

  it.each([
    {
      title: 'is one of the options of a select field',
      operand: ViewFilterOperand.IS,
      options: ['PROPOSAL'],
      getExpected: () => ({ [proposalByEmail]: 1, [proposalByPhone]: 1 }),
    },
    {
      title: 'is not one of the options of a select field',
      operand: ViewFilterOperand.IS_NOT,
      options: ['PROPOSAL'],
      getExpected: () => ({ [customerByEmail]: 1 }),
    },
  ])(
    'counts records whose stage $title',
    async ({ operand, options, getExpected }) => {
      await expect(
        getCountsByName({
          getBoundFieldMetadataId: () =>
            fixture.opportunity.selectFieldMetadataId,
          operand,
          options,
        }),
      ).resolves.toEqual(getExpected());
    },
  );

  it.each([
    {
      title: 'contain one of the chosen options',
      operand: ViewFilterOperand.IS,
      getExpected: () => ({ [proposalByPhone]: 1, [customerByEmail]: 1 }),
    },
    {
      title: 'contain none of the chosen options',
      operand: ViewFilterOperand.IS_NOT,
      getExpected: () => ({ [proposalByEmail]: 1 }),
    },
  ])(
    'counts records whose multi-select values $title',
    async ({ operand, getExpected }) => {
      await expect(
        getCountsByName({
          getBoundFieldMetadataId: () => multiSelectFieldMetadataId,
          operand,
          options: ['PHONE'],
        }),
      ).resolves.toEqual(getExpected());
    },
  );

  it.each([
    {
      title: 'ignores options the stage field does not have',
      getBoundFieldMetadataId: () => fixture.opportunity.selectFieldMetadataId,
      operand: ViewFilterOperand.IS,
      options: ['EMAIL', 'PROPOSAL'],
      getExpected: () => ({ [proposalByEmail]: 1, [proposalByPhone]: 1 }),
    },
    {
      title: 'matches nothing when no chosen option exists on the stage field',
      getBoundFieldMetadataId: () => fixture.opportunity.selectFieldMetadataId,
      operand: ViewFilterOperand.IS,
      options: ['EMAIL'],
      getExpected: () => ({}),
    },
    {
      title:
        'excludes nothing when no excluded option exists on the stage field',
      getBoundFieldMetadataId: () => fixture.opportunity.selectFieldMetadataId,
      operand: ViewFilterOperand.IS_NOT,
      options: ['EMAIL'],
      getExpected: () => ({
        [proposalByEmail]: 1,
        [proposalByPhone]: 1,
        [customerByEmail]: 1,
      }),
    },
    {
      title:
        'matches nothing when no chosen option exists on the multi-select field',
      getBoundFieldMetadataId: () => multiSelectFieldMetadataId,
      operand: ViewFilterOperand.IS,
      options: ['PROPOSAL'],
      getExpected: () => ({}),
    },
    {
      title:
        'excludes nothing when no excluded option exists on the multi-select field',
      getBoundFieldMetadataId: () => multiSelectFieldMetadataId,
      operand: ViewFilterOperand.IS_NOT,
      options: ['PROPOSAL'],
      getExpected: () => ({
        [proposalByEmail]: 1,
        [proposalByPhone]: 1,
        [customerByEmail]: 1,
      }),
    },
  ])('$title', async ({ getExpected, ...input }) => {
    await expect(getCountsByName(input)).resolves.toEqual(getExpected());
  });

  it('rejects a select filter value that is not a list of options', async () => {
    const filter = fixture.buildSelectFilter(
      fixture.opportunity.selectFieldMetadataId,
    );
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
                fieldMetadataId: fixture.opportunity.selectFieldMetadataId,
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
            }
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

    expect(response.body.errors?.[0]?.message).toBe(
      'Invalid dashboard filter value',
    );
  });
});
