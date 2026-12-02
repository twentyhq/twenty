import { renderHook } from '@testing-library/react';

import { useAdjacentRecordId } from '@/object-record/record-show/hooks/useAdjacentRecordId';
import { useRecordPositionInView } from '@/object-record/record-show/hooks/useRecordPositionInView';

const mockFindManyRecords = jest.fn();

jest.mock('@/object-record/hooks/useFindManyRecords', () => ({
  useFindManyRecords: (options: unknown) => mockFindManyRecords(options),
}));
jest.mock('@/object-metadata/hooks/useObjectMetadataItem', () => ({
  useObjectMetadataItem: () => ({
    objectMetadataItem: { nameSingular: 'company' },
  }),
}));
jest.mock('@/views/hooks/useQueryVariablesFromParentView', () => ({
  useQueryVariablesFromParentView: () => ({
    filter: { ownerId: { eq: 'owner' } },
    orderBy: [{ id: 'AscNullsFirst' }],
    isSoftDeleteFilterActive: false,
  }),
}));

const currentRecord = { objectNameSingular: 'company', objectRecordId: 'b' };
const cursorResult = {
  records: [{ id: 'b', deletedAt: '2026-01-01' }],
  loading: false,
};
const emptyResult = { records: [], totalCount: 0, loading: false };

beforeEach(() => {
  mockFindManyRecords.mockReset();
});

it('loads the breadcrumb counts without wraparound queries and retains the rank while loading', () => {
  mockFindManyRecords
    .mockReturnValueOnce(cursorResult)
    .mockReturnValueOnce(emptyResult)
    .mockReturnValueOnce({ ...emptyResult, totalCount: 2 });

  const { result, rerender } = renderHook(() =>
    useRecordPositionInView(currentRecord),
  );

  expect(result.current).toEqual({ rankInView: 0, totalCount: 3 });
  expect(mockFindManyRecords).toHaveBeenCalledTimes(3);

  mockFindManyRecords.mockReturnValue({ records: [], loading: true });
  rerender();
  expect(result.current).toEqual({ rankInView: 0, totalCount: 3 });
});

it.each([
  { direction: 'next', operator: 'gt', order: 'AscNullsFirst' },
  { direction: 'previous', operator: 'lt', order: 'DescNullsLast' },
] as const)(
  'queries only the $direction neighbor and wraps within the same filtered list at its boundary',
  ({ direction, operator, order }) => {
    const parentViewFilter = {
      and: [{ ownerId: { eq: 'owner' } }, { deletedAt: { is: 'NOT_NULL' } }],
    };
    const expectedListOptions = {
      filter: parentViewFilter,
      orderBy: [{ id: order }],
      withSoftDeleted: true,
    };
    mockFindManyRecords
      .mockReturnValueOnce(cursorResult)
      .mockReturnValueOnce({
        records: [{ id: 'neighbor' }],
        totalCount: 1,
        loading: false,
      })
      .mockReturnValueOnce(emptyResult);
    const { result, rerender } = renderHook(() =>
      useAdjacentRecordId({ ...currentRecord, direction }),
    );

    expect(result.current).toEqual({
      adjacentRecordId: 'neighbor',
      loading: false,
    });
    expect(mockFindManyRecords).toHaveBeenCalledTimes(3);
    expect(mockFindManyRecords).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        ...expectedListOptions,
        filter: {
          and: [parentViewFilter, { or: [{ id: { [operator]: 'b' } }] }],
        },
        skip: false,
      }),
    );
    expect(mockFindManyRecords).toHaveBeenLastCalledWith(
      expect.objectContaining({ ...expectedListOptions, skip: true }),
    );

    mockFindManyRecords
      .mockReturnValueOnce(cursorResult)
      .mockReturnValueOnce(emptyResult)
      .mockReturnValueOnce({ records: [{ id: 'boundary' }], loading: false });
    rerender();

    expect(result.current).toEqual({
      adjacentRecordId: 'boundary',
      loading: false,
    });
    expect(mockFindManyRecords).toHaveBeenLastCalledWith(
      expect.objectContaining({ ...expectedListOptions, skip: false }),
    );
  },
);
