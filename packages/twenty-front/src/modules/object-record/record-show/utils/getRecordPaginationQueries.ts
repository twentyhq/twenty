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
  currentRecord: fetchedCurrentRecord,
  cursor,
  direction,
  isSoftDeleteFilterActive,
  isCurrentRecordLoading,
  shouldSkip = false,
}: {
  objectNameSingular: string;
  orderBy: RecordGqlOperationOrderBy;
  filter: RecordGqlOperationFilter;
  currentRecord: ObjectRecord | undefined;
  cursor?: string | null;
  direction: 'previous' | 'next';
  isSoftDeleteFilterActive: boolean;
  isCurrentRecordLoading: boolean;
  shouldSkip?: boolean;
}) => {
  const currentRecord = shouldSkip ? undefined : fetchedCurrentRecord;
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
  const boundaryQuery = {
    objectNameSingular,
    orderBy: isForwardPagination ? orderBy : reverseOrderBy(orderBy),
    filter: parentViewFilter,
    recordGqlFields: { id: true } satisfies RecordGqlFields,
    limit: 1,
    withSoftDeleted,
    shouldIncludeTotalCount: false,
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
  const totalCountQuery = {
    ...boundaryQuery,
    shouldIncludeTotalCount: true,
    skip: isCurrentRecordLoading || !isDefined(cursorFilter),
    fetchPolicy: 'network-only' as const,
  };

  return {
    isCurrentRecordLoading,
    isPositionUnsupported,
    boundaryQuery,
    adjacentQuery: {
      ...boundaryQuery,
      orderBy,
      skip:
        isCurrentRecordLoading ||
        !isDefined(currentRecord) ||
        !isDefined(cursor),
      cursorFilter: isDefined(cursor) ? { cursor, cursorDirection } : undefined,
      fetchPolicy: 'no-cache' as const,
    },
    totalCountQuery,
    countBeforeQuery: {
      ...totalCountQuery,
      filter: combineFilters(
        [parentViewFilter, cursorFilter].filter(isDefined),
      ),
    },
  };
};
