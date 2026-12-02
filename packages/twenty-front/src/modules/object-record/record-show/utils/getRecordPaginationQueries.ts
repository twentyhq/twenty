import { computeCursorArgFilter } from '@/object-record/graphql/utils/computeCursorArgFilter';
import { reverseOrderBy } from '@/object-record/graphql/utils/reverseOrderBy';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import {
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
  direction,
  isSoftDeleteFilterActive,
  isCurrentRecordLoading,
}: {
  objectNameSingular: string;
  orderBy: RecordGqlOperationOrderBy;
  filter: RecordGqlOperationFilter;
  currentRecord: ObjectRecord | undefined;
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
  const listQuery = {
    objectNameSingular,
    orderBy: isForwardPagination ? orderBy : reverseOrderBy(orderBy),
    filter: parentViewFilter,
    recordGqlFields: { id: true } satisfies RecordGqlFields,
    limit: 1,
    withSoftDeleted,
  };
  const cursorFilter = isDefined(currentRecord)
    ? computeCursorArgFilter({
        orderBy,
        cursorRecordValues: currentRecord,
        isForwardPagination,
      })
    : undefined;

  return {
    isCurrentRecordLoading,
    listQuery,
    adjacentQuery: {
      ...listQuery,
      filter: combineFilters(
        [parentViewFilter, cursorFilter].filter(isDefined),
      ),
      skip: isCurrentRecordLoading || !isDefined(cursorFilter),
      fetchPolicy: 'network-only' as const,
    },
  };
};
