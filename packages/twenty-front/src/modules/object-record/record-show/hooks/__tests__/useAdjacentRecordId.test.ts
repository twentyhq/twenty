import { renderHook } from '@testing-library/react';

import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useAdjacentRecordId } from '@/object-record/record-show/hooks/useAdjacentRecordId';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const mockRecord = { cursorId: 'previous-record', boundaryId: 'first-record' };

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: ({
    skip,
    recordGqlFields,
    cursorFilter,
  }: UseFindManyRecordsParams<ObjectRecord>) => {
    if (recordGqlFields?.deletedAt === true) {
      return {
        records: [{ id: mockRecord.cursorId }],
        pageInfo: { endCursor: 'opaque-cursor' },
        loading: false,
      };
    }

    const isBoundaryQuery = skip !== true && cursorFilter === undefined;
    if (skip !== true && !isBoundaryQuery) {
      expect(cursorFilter).toEqual({
        cursor: 'opaque-cursor',
        cursorDirection: 'after',
      });
    }
    return {
      records: isBoundaryQuery ? [{ id: mockRecord.boundaryId }] : [],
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
  mockRecord.cursorId = 'last-record';
  rerender();
  expect(result.current.adjacentRecordId).toBe('first-record');
  mockRecord.boundaryId = 'last-record';
  rerender();
  expect(result.current.adjacentRecordId).toBeUndefined();
});
