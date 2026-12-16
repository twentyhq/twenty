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
import { WORKSPACE_MEMBER_DATA_SEED_IDS } from 'src/engine/workspace-manager/dev-seeder/data/constants/workspace-member-data-seeds.constant';

describe('Dashboard relation filters on chart data', () => {
  const fixture = setupPageLayoutFilterBindingTestFixture();

  const recordIds = [v4(), v4(), v4()];
  const companyId = v4();
  const chartFilterValue = `relation-chart-filter-${v4()}`;
  const ownedByMe = `${chartFilterValue} owned by me`;
  const ownedByJony = `${chartFilterValue} owned by Jony`;
  const withoutOwner = `${chartFilterValue} without owner`;

  beforeAll(async () => {
    const companyResponse = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        data: [
          {
            id: companyId,
            name: `${chartFilterValue} company`,
            accountOwnerId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
            workPolicy: ['REMOTE_WORK'],
          },
        ],
        upsert: true,
      }),
    );

    expect(companyResponse.body.errors).toBeUndefined();

    const response = await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'opportunity',
        objectMetadataPluralName: 'opportunities',
        gqlFields: 'id',
        data: [
          {
            id: recordIds[0],
            name: ownedByMe,
            ownerId: WORKSPACE_MEMBER_DATA_SEED_IDS.JANE,
            companyId,
          },
          {
            id: recordIds[1],
            name: ownedByJony,
            ownerId: WORKSPACE_MEMBER_DATA_SEED_IDS.JONY,
          },
          { id: recordIds[2], name: withoutOwner, ownerId: null },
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
    await makeGraphqlApiRequest(
      deleteManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id',
        filter: { id: { in: [companyId] } },
      }),
    );
  });

  const queryCountsByName = async ({
    operand,
    value,
    getFilter = () =>
      fixture.buildRelationFilter(
        fixture.objectMetadataIdByNameSingular.workspaceMember,
      ),
    getBinding = () => ({
      fieldMetadataId: fixture.opportunity.findFieldId('owner'),
    }),
  }: {
    operand: ViewFilterOperand;
    value: string;
    getFilter?: () =>
      | ReturnType<typeof fixture.buildRelationFilter>
      | ReturnType<typeof fixture.buildSelectFilter>;
    getBinding?: () => {
      fieldMetadataId: string;
      relationTargetFieldMetadataId?: string;
      subFieldName?: string;
    };
  }) => {
    const filter = getFilter();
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
            bindings: [{ pageLayoutWidgetId: widget.id, ...getBinding() }],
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

  it.each([
    {
      title: 'are owned by the viewer',
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentWorkspaceMemberSelected: true,
        selectedRecordIds: [],
      }),
      getExpected: () => ({ [ownedByMe]: 1 }),
    },
    {
      title: 'are not owned by the viewer',
      operand: ViewFilterOperand.IS_NOT,
      value: JSON.stringify({
        isCurrentWorkspaceMemberSelected: true,
        selectedRecordIds: [],
      }),
      getExpected: () => ({ [ownedByJony]: 1, [withoutOwner]: 1 }),
    },
    {
      title: 'are owned by a chosen member',
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        selectedRecordIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      }),
      getExpected: () => ({ [ownedByJony]: 1 }),
    },
    {
      title: 'were created by the viewer',
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        isCurrentWorkspaceMemberSelected: true,
        selectedRecordIds: [],
      }),
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('createdBy'),
        subFieldName: 'workspaceMemberId',
      }),
      getExpected: () => ({
        [ownedByMe]: 1,
        [ownedByJony]: 1,
        [withoutOwner]: 1,
      }),
    },
    {
      title: 'were created by a member',
      operand: ViewFilterOperand.IS_NOT_EMPTY,
      value: '',
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('createdBy'),
        subFieldName: 'workspaceMemberId',
      }),
      getExpected: () => ({
        [ownedByMe]: 1,
        [ownedByJony]: 1,
        [withoutOwner]: 1,
      }),
    },
    {
      title: 'were not created by a member',
      operand: ViewFilterOperand.IS_EMPTY,
      value: '',
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('createdBy'),
        subFieldName: 'workspaceMemberId',
      }),
      getExpected: () => ({}),
    },
    {
      title: 'belong to a company with a chosen work policy',
      operand: ViewFilterOperand.IS,
      value: JSON.stringify(['REMOTE_WORK']),
      getFilter: () =>
        fixture.buildSelectFilter(fixture.company.findFieldId('workPolicy')),
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('company'),
        relationTargetFieldMetadataId:
          fixture.company.findFieldId('workPolicy'),
      }),
      getExpected: () => ({ [ownedByMe]: 1 }),
    },
    {
      title: 'belong to a company whose account owner is a chosen member',
      operand: ViewFilterOperand.IS,
      value: JSON.stringify({
        selectedRecordIds: [WORKSPACE_MEMBER_DATA_SEED_IDS.JONY],
      }),
      getBinding: () => ({
        fieldMetadataId: fixture.opportunity.findFieldId('company'),
        relationTargetFieldMetadataId:
          fixture.company.findFieldId('accountOwner'),
      }),
      getExpected: () => ({ [ownedByMe]: 1 }),
    },
  ])('counts records that $title', async ({ getExpected, ...value }) => {
    const response = await queryCountsByName(value);

    expect(response.body.errors).toBeUndefined();

    const data: { key: string; value: number }[] =
      response.body.data.pieChartData.data;

    expect(
      Object.fromEntries(data.map(({ key, value }) => [key, value])),
    ).toEqual(getExpected());
  });

  it('rejects a relation filter value that is not a record selection', async () => {
    const response = await queryCountsByName({
      operand: ViewFilterOperand.IS,
      value: JSON.stringify(['PROPOSAL']),
    });

    expect(response.body.errors?.[0]?.message).toBe(
      'Invalid dashboard filter value',
    );
  });
});
