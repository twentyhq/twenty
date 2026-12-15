import { getRecordPaginationQueries } from '@/object-record/record-show/utils/getRecordPaginationQueries';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import {
  type RecordGqlOperationFilter,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';

const orderBy: RecordGqlOperationOrderBy = [
  { name: 'AscNullsLast' },
  { position: 'AscNullsFirst' },
];
const filter: RecordGqlOperationFilter = { city: { eq: 'Paris' } };
const currentRecord: ObjectRecord = {
  __typename: 'Company',
  id: 'current-record',
  name: 'Acme',
  position: 1,
};

const getQueries = (
  overrides: Partial<Parameters<typeof getRecordPaginationQueries>[0]>,
) =>
  getRecordPaginationQueries({
    objectNameSingular: 'company',
    orderBy,
    filter,
    currentRecord,
    cursor: 'opaque-cursor',
    direction: 'next',
    isSoftDeleteFilterActive: false,
    isCurrentRecordLoading: false,
    ...overrides,
  });

describe('getRecordPaginationQueries', () => {
  it('should ask for the record after the cursor and wrap to the first record of the list', () => {
    const { adjacentQuery, boundaryQuery } = getQueries({ direction: 'next' });

    expect(adjacentQuery).toMatchObject({
      skip: false,
      filter,
      orderBy,
      cursorFilter: { cursor: 'opaque-cursor', cursorDirection: 'after' },
    });
    expect(boundaryQuery).toMatchObject({ filter, orderBy });
  });

  it('should ask for the record before the cursor and wrap to the last record of the list', () => {
    const { adjacentQuery, boundaryQuery } = getQueries({
      direction: 'previous',
    });

    expect(adjacentQuery).toMatchObject({
      skip: false,
      filter,
      orderBy,
      cursorFilter: { cursor: 'opaque-cursor', cursorDirection: 'before' },
    });
    expect(boundaryQuery).toMatchObject({
      filter,
      orderBy: [{ name: 'DescNullsFirst' }, { position: 'DescNullsLast' }],
    });
  });

  it('requests counts only for the position and total displayed in the breadcrumb', () => {
    const { adjacentQuery, boundaryQuery, countBeforeQuery, totalCountQuery } =
      getQueries({ direction: 'previous' });

    expect(adjacentQuery.shouldIncludeTotalCount).toBe(false);
    expect(boundaryQuery.shouldIncludeTotalCount).toBe(false);
    expect(countBeforeQuery).toMatchObject({
      shouldIncludeTotalCount: true,
      skip: false,
    });
    expect(totalCountQuery).toMatchObject({
      shouldIncludeTotalCount: true,
      skip: false,
      filter,
    });
  });

  it('skips both hidden breadcrumb counts even with a cached record and cursor', () => {
    const { countBeforeQuery, totalCountQuery } = getQueries({
      shouldSkip: true,
    });

    expect(countBeforeQuery.skip).toBe(true);
    expect(totalCountQuery.skip).toBe(true);
  });

  it('should skip the adjacent query until the current record and its cursor are known', () => {
    expect(
      getQueries({ isCurrentRecordLoading: true }).adjacentQuery.skip,
    ).toBe(true);
    expect(getQueries({ cursor: undefined }).adjacentQuery.skip).toBe(true);
    expect(getQueries({ currentRecord: undefined }).adjacentQuery.skip).toBe(
      true,
    );
  });

  it('should paginate a deleted record among deleted records only', () => {
    const { adjacentQuery } = getQueries({
      currentRecord: {
        ...currentRecord,
        deletedAt: '2026-01-01T00:00:00.000Z',
      },
    });

    expect(adjacentQuery).toMatchObject({
      withSoftDeleted: true,
      filter: { and: [filter, { deletedAt: { is: 'NOT_NULL' } }] },
    });
  });

  it('should count the position only when every sort value can be compared', () => {
    expect(getQueries({}).countBeforeQuery.skip).toBe(false);

    const { isPositionUnsupported, countBeforeQuery } = getQueries({
      currentRecord: { ...currentRecord, name: null },
    });

    expect(isPositionUnsupported).toBe(true);
    expect(countBeforeQuery.skip).toBe(true);
  });

  it('should count the position on a composite sort only when every sub-field can be compared', () => {
    const compositeOrderBy: RecordGqlOperationOrderBy = [
      { name: { firstName: 'AscNullsLast', lastName: 'AscNullsLast' } },
    ];

    const { isPositionUnsupported, countBeforeQuery } = getQueries({
      orderBy: compositeOrderBy,
      currentRecord: {
        ...currentRecord,
        name: { firstName: 'Ada', lastName: 'Lovelace' },
      },
    });

    expect(isPositionUnsupported).toBe(false);
    expect(countBeforeQuery.skip).toBe(false);
    expect(
      getQueries({
        orderBy: compositeOrderBy,
        currentRecord: {
          ...currentRecord,
          name: { firstName: 'Ada', lastName: null },
        },
      }).isPositionUnsupported,
    ).toBe(true);
  });
});
