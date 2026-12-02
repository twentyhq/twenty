import { renderHook } from '@testing-library/react';

import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useAdjacentRecordId } from '@/object-record/record-show/hooks/useAdjacentRecordId';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

let mockCursorId = 'previous-record';

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: ({
    skip,
    recordGqlFields,
    fetchPolicy,
  }: UseFindManyRecordsParams<ObjectRecord>) => {
    if (recordGqlFields?.deletedAt) {
      return { records: [{ id: mockCursorId }], loading: false };
    }

    const isBoundaryQuery = !skip && fetchPolicy !== 'network-only';
    return {
      records: isBoundaryQuery ? [{ id: 'first-record' }] : [],
      loading: false,
      totalCount: 0,
    };
  },
}));

it('finishes without a target for a stale cursor and wraps once the current record is loaded', () => {
  const { result, rerender } = renderHook(
    () =>
      useAdjacentRecordId({
        objectNameSingular: 'company',
        objectRecordId: 'last-record',
        direction: 'next',
      }),
    { wrapper: getJestMetadataAndApolloMocksWrapper({}) },
  );

  expect(result.current).toEqual({
    adjacentRecordId: undefined,
    isLoading: false,
  });
  mockCursorId = 'last-record';
  rerender();
  expect(result.current.adjacentRecordId).toBe('first-record');
});
