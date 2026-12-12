import { renderHook } from '@testing-library/react';
import {
  RecordFilterGroupLogicalOperator,
  ViewFilterOperand,
} from 'twenty-shared/types';

import { useGraphWidgetQueryCommon } from '@/page-layout/widgets/graph/hooks/useGraphWidgetQueryCommon';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { TEST_PIE_CHART_CONFIGURATION } from '~/testing/mock-data/widget-configurations';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');
const closeDateField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'closeDate',
});
const stageField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'stage',
});

describe('useGraphWidgetQueryCommon', () => {
  it('should add the dashboard filters to the chart filter', () => {
    const { result } = renderHook(
      () =>
        useGraphWidgetQueryCommon({
          objectMetadataItemId: opportunity.id,
          configuration: {
            ...TEST_PIE_CHART_CONFIGURATION,
            aggregateFieldMetadataId: closeDateField.id,
            filter: {
              recordFilterGroups: [
                {
                  id: 'root-group',
                  logicalOperator: RecordFilterGroupLogicalOperator.AND,
                },
              ],
              recordFilters: [
                {
                  id: 'stage-filter',
                  fieldMetadataId: stageField.id,
                  operand: ViewFilterOperand.IS_NOT_EMPTY,
                  value: '',
                  recordFilterGroupId: 'root-group',
                },
              ],
            },
          },
          dashboardRecordFilters: [
            {
              fieldMetadataId: closeDateField.id,
              operand: ViewFilterOperand.IS_AFTER,
              value: '2026-12-14T18:30:00Z',
            },
          ],
        }),
      { wrapper: getJestMetadataAndApolloMocksWrapper({}) },
    );

    expect(result.current.gqlOperationFilter).toEqual({
      and: [
        { closeDate: { gte: '2026-12-14T18:30:00Z' } },
        { and: [{ not: { stage: { is: 'NULL' } } }] },
      ],
    });
  });
});
