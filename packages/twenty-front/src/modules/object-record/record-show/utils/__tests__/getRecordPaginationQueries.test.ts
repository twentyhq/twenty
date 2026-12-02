import { getRecordPaginationQueries } from '@/object-record/record-show/utils/getRecordPaginationQueries';

it.each([
  { direction: 'next', operator: 'gt', order: 'AscNullsFirst' },
  { direction: 'previous', operator: 'lt', order: 'DescNullsLast' },
] as const)(
  'paginates $direction within the deleted records matching the parent view',
  ({ direction, operator, order }) => {
    const parentViewFilter = {
      and: [{ ownerId: { eq: 'owner' } }, { deletedAt: { is: 'NOT_NULL' } }],
    };
    const { listQuery, adjacentQuery } = getRecordPaginationQueries({
      direction,
      objectNameSingular: 'company',
      currentRecord: {
        id: 'one',
        __typename: 'Company',
        deletedAt: '2026-01-03',
      },
      filter: { ownerId: { eq: 'owner' } },
      orderBy: [{ id: 'AscNullsFirst' }],
      isCurrentRecordLoading: false,
      isSoftDeleteFilterActive: false,
    });
    expect(listQuery).toMatchObject({
      filter: parentViewFilter,
      orderBy: [{ id: order }],
      withSoftDeleted: true,
    });
    expect(adjacentQuery).toMatchObject({
      filter: {
        and: [parentViewFilter, { or: [{ id: { [operator]: 'one' } }] }],
      },
      skip: false,
    });
  },
);
