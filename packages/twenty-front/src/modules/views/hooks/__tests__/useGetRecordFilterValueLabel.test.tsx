import { renderHook } from '@testing-library/react';
import { ViewFilterOperand } from 'twenty-shared/types';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { useGetRecordFilterValueLabel } from '@/views/hooks/useGetRecordFilterValueLabel';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const recordFilter: RecordFilter = {
  id: 'record-filter',
  fieldMetadataId: 'field-metadata',
  type: 'TEXT',
  label: 'Name',
  operand: ViewFilterOperand.CONTAINS,
  value: 'acme',
  displayValue: 'acme',
};

describe('useGetRecordFilterValueLabel', () => {
  it.each([
    ['the value', recordFilter, 'acme'],
    ['nothing without a value', { ...recordFilter, value: '' }, ''],
    [
      'nothing when the condition ignores a leftover value',
      { ...recordFilter, operand: ViewFilterOperand.IS_EMPTY },
      '',
    ],
  ])('shows %s', (_, filter, expectedLabel) => {
    const { result } = renderHook(() => useGetRecordFilterValueLabel(), {
      wrapper: getJestMetadataAndApolloMocksWrapper({ apolloMocks: [] }),
    });

    expect(result.current.getRecordFilterValueLabel(filter)).toBe(
      expectedLabel,
    );
  });
});
