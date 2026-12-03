import { renderHook } from '@testing-library/react';
import { isDefined } from 'twenty-shared/utils';

import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useAdjacentRecordId } from '@/object-record/record-show/hooks/useAdjacentRecordId';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

type PaginationQuery = Pick<
  UseFindManyRecordsParams<ObjectRecord>,
  'skip' | 'recordGqlFields' | 'cursorFilter'
>;

const mockRecord = { cursorId: 'previous-record', boundaryId: 'first-record' };

const mockFindManyRecords = jest.fn(
  ({ skip = false, recordGqlFields, cursorFilter }: PaginationQuery) => {
    if (isDefined(recordGqlFields?.deletedAt)) {
      return {
        records: [{ id: mockRecord.cursorId }],
        pageInfo: { endCursor: 'opaque-cursor' },
        loading: false,
      };
    }

    return {
      records:
        skip || isDefined(cursorFilter) ? [] : [{ id: mockRecord.boundaryId }],
      loading: false,
    };
  },
);

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: (query: PaginationQuery) => mockFindManyRecords(query),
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
  mockRecord.cursorId = 'last-record';
  rerender();
  expect(result.current.adjacentRecordId).toBe('first-record');
  expect(mockFindManyRecords).toHaveBeenCalledWith(
    expect.objectContaining({
      skip: false,
      cursorFilter: { cursor: 'opaque-cursor', cursorDirection: 'after' },
    }),
  );
  mockRecord.boundaryId = 'last-record';
  rerender();
  expect(result.current.adjacentRecordId).toBeUndefined();
});
