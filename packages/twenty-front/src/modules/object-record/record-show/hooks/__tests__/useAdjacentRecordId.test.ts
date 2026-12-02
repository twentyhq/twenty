import { renderHook } from '@testing-library/react';

import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useAdjacentRecordId } from '@/object-record/record-show/hooks/useAdjacentRecordId';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';

const mockCursor = jest.fn<
  { records: { id: string }[]; loading: boolean; error?: Error },
  []
>();
const mockNeighbors = jest.fn<
  { records: { id: string }[]; totalCount: number; loading: boolean },
  []
>();

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: ({
    skip,
    recordGqlFields,
    fetchPolicy,
  }: UseFindManyRecordsParams<ObjectRecord>) => {
    if (recordGqlFields?.deletedAt) {
      return mockCursor();
    }
    if (skip) {
      return { records: [], loading: false };
    }
    if (fetchPolicy === 'network-only') {
      return mockNeighbors();
    }
    return { records: [{ id: 'boundary' }], loading: false };
  },
}));

const currentRecord = {
  objectNameSingular: 'company',
  objectRecordId: 'one',
  direction: 'next' as const,
};

it('finishes without a destination when the cursor record is unavailable', () => {
  mockCursor.mockReturnValue({ records: [], loading: true });
  const { result, rerender } = renderHook(
    () => useAdjacentRecordId(currentRecord),
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({}),
    },
  );
  expect(result.current).toEqual({
    isLoading: true,
    adjacentRecordId: undefined,
  });
  mockCursor.mockReturnValue({ records: [], loading: false });
  rerender();
  expect(result.current).toEqual({
    isLoading: false,
    adjacentRecordId: undefined,
  });
  mockCursor.mockReturnValue({
    records: [{ id: 'one' }],
    loading: false,
    error: new Error('Failed to load record'),
  });
  rerender();
  expect(result.current).toEqual({
    isLoading: false,
    adjacentRecordId: undefined,
  });
});

it('wraps to the list boundary only after the adjacent query returns no record', () => {
  mockCursor.mockReturnValue({ records: [{ id: 'one' }], loading: false });
  mockNeighbors.mockReturnValue({
    records: [{ id: 'neighbor' }],
    totalCount: 1,
    loading: false,
  });
  const { result, rerender } = renderHook(
    () => useAdjacentRecordId(currentRecord),
    {
      wrapper: getJestMetadataAndApolloMocksWrapper({}),
    },
  );
  expect(result.current).toEqual({
    isLoading: false,
    adjacentRecordId: 'neighbor',
  });
  mockNeighbors.mockReturnValue({ records: [], totalCount: 0, loading: false });
  rerender();
  expect(result.current).toEqual({
    isLoading: false,
    adjacentRecordId: 'boundary',
  });
});
