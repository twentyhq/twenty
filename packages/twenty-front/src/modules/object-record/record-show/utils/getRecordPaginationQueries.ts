import { canCountRecordsBeforeCursor } from '@/object-record/record-show/utils/canCountRecordsBeforeCursor';
import { computeCursorArgFilter } from '@/object-record/graphql/utils/computeCursorArgFilter';
import { reverseOrderBy } from '@/object-record/graphql/utils/reverseOrderBy';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import {
  type QueryCursorDirection,
  type RecordGqlFields,
  type RecordGqlOperationFilter,
  type RecordGqlOperationOrderBy,
} from 'twenty-shared/types';
import { combineFilters, isDefined } from 'twenty-shared/utils';

export const getRecordPaginationQueries = ({
  objectNameSingular,
  orderBy,
  filter,
  currentRecord,
  cursor,
  direction,
  isSoftDeleteFilterActive,
  isCurrentRecordLoading,
}: {
  objectNameSingular: string;
  orderBy: RecordGqlOperationOrderBy;
  filter: RecordGqlOperationFilter;
  currentRecord: ObjectRecord | undefined;
  cursor?: string | null;
  direction: 'previous' | 'next';
  isSoftDeleteFilterActive: boolean;
  isCurrentRecordLoading: boolean;
}) => {
  const isCurrentRecordDeleted = isDefined(currentRecord?.deletedAt);
  const withSoftDeleted = isSoftDeleteFilterActive || isCurrentRecordDeleted;

  const deletedOnlyFilter = isCurrentRecordDeleted
    ? { deletedAt: { is: 'NOT_NULL' as const } }
    : undefined;

  const parentViewFilter = combineFilters(
    [filter, deletedOnlyFilter].filter(isDefined),
  );

  const isForwardPagination = direction === 'next';
  const cursorDirection: QueryCursorDirection = isForwardPagination
    ? 'after'
    : 'before';
  const listQuery = {
    objectNameSingular,
    orderBy: isForwardPagination ? orderBy : reverseOrderBy(orderBy),
    filter: parentViewFilter,
    recordGqlFields: { id: true } satisfies RecordGqlFields,
    limit: 1,
    withSoftDeleted,
  };
  const isPositionUnsupported =
    isDefined(currentRecord) &&
    !canCountRecordsBeforeCursor({ orderBy, record: currentRecord });
  const cursorFilter =
    isDefined(currentRecord) && !isPositionUnsupported
      ? computeCursorArgFilter({
          orderBy,
          cursorRecordValues: currentRecord,
          isForwardPagination: false,
        })
      : undefined;

  return {
    isCurrentRecordLoading,
    isPositionUnsupported,
    listQuery,
    adjacentQuery: {
      ...listQuery,
      orderBy,
      skip:
        isCurrentRecordLoading ||
        !isDefined(currentRecord) ||
        !isDefined(cursor),
      cursorFilter: isDefined(cursor) ? { cursor, cursorDirection } : undefined,
      fetchPolicy: 'no-cache' as const,
    },
    countBeforeQuery: {
      ...listQuery,
      filter: combineFilters(
        [parentViewFilter, cursorFilter].filter(isDefined),
      ),
      skip: isCurrentRecordLoading || !isDefined(cursorFilter),
      fetchPolicy: 'network-only' as const,
    },
  };
};
