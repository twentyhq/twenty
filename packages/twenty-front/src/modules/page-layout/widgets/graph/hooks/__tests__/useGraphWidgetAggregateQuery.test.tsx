import { renderHook } from '@testing-library/react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { useAggregateRecords } from '@/object-record/hooks/useAggregateRecords';
import { useGraphWidgetAggregateQuery } from '@/page-layout/widgets/graph/hooks/useGraphWidgetAggregateQuery';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { TEST_AGGREGATE_CHART_CONFIGURATION } from '~/testing/mock-data/widget-configurations';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

jest.mock('@/object-record/hooks/useAggregateRecords', () => ({
  useAggregateRecords: jest.fn(() => ({
    data: {},
    loading: false,
    error: undefined,
  })),
}));

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const closeDateField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'closeDate',
});
const stageField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'stage',
});

const DASHBOARD_RECORD_FILTERS = [
  {
    fieldMetadataId: closeDateField.id,
    operand: ViewFilterOperand.IS_AFTER,
    value: '2026-12-14T18:30:00Z',
  },
];

const DASHBOARD_GQL_FILTER = {
  closeDate: { gte: '2026-12-14T18:30:00Z' },
};

const AGGREGATE_QUERIES_PER_RENDER = 3;

const getLastRenderAggregateQueries = () =>
  jest
    .mocked(useAggregateRecords)
    .mock.calls.slice(-AGGREGATE_QUERIES_PER_RENDER)
    .map(([{ filter, skip }]) => ({ filter, skip }));

describe('useGraphWidgetAggregateQuery', () => {
  beforeEach(() => {
    jest.mocked(useAggregateRecords).mockClear();
  });

  it('should filter the aggregate by the dashboard filters', () => {
    renderHook(
      () =>
        useGraphWidgetAggregateQuery({
          objectMetadataItemId: opportunity.id,
          configuration: {
            ...TEST_AGGREGATE_CHART_CONFIGURATION,
            aggregateFieldMetadataId: closeDateField.id,
          },
          dashboardRecordFilters: DASHBOARD_RECORD_FILTERS,
        }),
      { wrapper: getJestMetadataAndApolloMocksWrapper({}) },
    );

    expect(getLastRenderAggregateQueries()).toEqual([
      { filter: DASHBOARD_GQL_FILTER, skip: false },
      { filter: DASHBOARD_GQL_FILTER, skip: true },
      { filter: DASHBOARD_GQL_FILTER, skip: true },
    ]);
  });

  it('should filter both ratio counts by the dashboard filters', () => {
    renderHook(
      () =>
        useGraphWidgetAggregateQuery({
          objectMetadataItemId: opportunity.id,
          configuration: {
            ...TEST_AGGREGATE_CHART_CONFIGURATION,
            aggregateFieldMetadataId: closeDateField.id,
            ratioAggregateConfig: {
              fieldMetadataId: stageField.id,
              optionValue: 'NEW',
            },
          },
          dashboardRecordFilters: DASHBOARD_RECORD_FILTERS,
        }),
      { wrapper: getJestMetadataAndApolloMocksWrapper({}) },
    );

    expect(getLastRenderAggregateQueries()).toEqual([
      { filter: DASHBOARD_GQL_FILTER, skip: true },
      {
        filter: { and: [DASHBOARD_GQL_FILTER, { stage: { eq: 'NEW' } }] },
        skip: false,
      },
      { filter: DASHBOARD_GQL_FILTER, skip: false },
    ]);
  });
});
