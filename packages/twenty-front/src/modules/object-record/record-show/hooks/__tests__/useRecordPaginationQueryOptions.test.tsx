import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useAdjacentRecordId } from '@/object-record/record-show/hooks/useAdjacentRecordId';
import { useRecordPositionInView } from '@/object-record/record-show/hooks/useRecordPositionInView';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { renderHook } from '@testing-library/react';

const record = { objectNameSingular: 'company', objectRecordId: 'current' };

const mockUseFindManyRecords = jest.fn(
  ({
    filter = {},
    cursorFilter,
    shouldIncludeTotalCount = true,
  }: UseFindManyRecordsParams<ObjectRecord>) => {
    if ('id' in filter) {
      return {
        records: [{ id: record.objectRecordId }],
        pageInfo: { endCursor: 'cursor' },
      };
    }

    const totalCount = 'or' in filter ? 2 : 5;

    return {
      records: cursorFilter ? [] : [{ id: 'first' }],
      totalCount: shouldIncludeTotalCount ? totalCount : undefined,
    };
  },
);

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: (params: UseFindManyRecordsParams<ObjectRecord>) =>
    mockUseFindManyRecords(params),
}));
jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: () => ({ objectMetadataItem: {} }),
}));
jest.mock('@/views/hooks/useQueryVariablesFromParentView', () => ({
  useQueryVariablesFromParentView: () => ({ filter: {}, orderBy: [] }),
}));

it('keeps both visible counts and skips the cursor and counts when hidden, even with cached data', () => {
  const { result, rerender } = renderHook(
    (skip: boolean) => useRecordPositionInView({ ...record, skip }),
    { initialProps: false },
  );

  expect(result.current).toMatchObject({ rankInView: 2, totalCount: 5 });
  mockUseFindManyRecords.mockClear();
  rerender(true);

  for (const [query] of mockUseFindManyRecords.mock.calls) {
    expect(query.skip).toBe(true);
  }
});

it('wraps to the first record without counting the current, adjacent or boundary queries', () => {
  mockUseFindManyRecords.mockClear();
  const { result } = renderHook(() =>
    useAdjacentRecordId({ ...record, direction: 'next' }),
  );

  expect(result.current.adjacentRecordId).toBe('first');
  for (const [query] of mockUseFindManyRecords.mock.calls) {
    expect(query.shouldIncludeTotalCount).toBe(false);
  }
});
