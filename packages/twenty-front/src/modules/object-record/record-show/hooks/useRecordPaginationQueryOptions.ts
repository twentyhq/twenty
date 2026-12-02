import { useParams } from 'react-router-dom';
import { doNotTranslate } from 'twenty-shared/i18n';
import { type RecordGqlFields } from 'twenty-shared/types';
import { combineFilters, isDefined } from 'twenty-shared/utils';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { computeCursorArgFilter } from '@/object-record/graphql/utils/computeCursorArgFilter';
import { reverseOrderBy } from '@/object-record/graphql/utils/reverseOrderBy';
import { extractOrderByFieldNames } from '@/object-record/graphql/utils/extractOrderByFieldNames';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useQueryVariablesFromParentView } from '@/views/hooks/useQueryVariablesFromParentView';

export const useRecordPaginationQueryOptions = ({
  objectNameSingular: propsObjectNameSingular,
  objectRecordId: propsObjectRecordId,
}: {
  objectNameSingular: string;
  objectRecordId: string;
}) => {
  const {
    objectNameSingular: paramObjectNameSingular,
    objectRecordId: paramObjectRecordId,
  } = useParams();

  const objectNameSingular = propsObjectNameSingular || paramObjectNameSingular;
  const objectRecordId = propsObjectRecordId || paramObjectRecordId;

  if (!objectNameSingular || !objectRecordId) {
    throw new Error(doNotTranslate('Object name or Record id is not defined'));
  }

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const { filter, orderBy, isSoftDeleteFilterActive } =
    useQueryVariablesFromParentView({
      objectMetadataItem,
    });

  const orderByGqlFields = extractOrderByFieldNames(orderBy);

  const { loading: loadingCurrentRecord, records: currentRecords } =
    useFindManyRecords({
      filter: { id: { eq: objectRecordId } },
      orderBy,
      limit: 1,
      objectNameSingular,
      recordGqlFields: { ...orderByGqlFields, deletedAt: true },
      withSoftDeleted: true,
    });

  const currentRecord = currentRecords[0];
  const isCurrentRecordDeleted = isDefined(currentRecord?.deletedAt);
  const withSoftDeleted = isSoftDeleteFilterActive || isCurrentRecordDeleted;

  const deletedOnlyFilter = isCurrentRecordDeleted
    ? { deletedAt: { is: 'NOT_NULL' as const } }
    : undefined;

  const parentViewFilter = combineFilters(
    [filter, deletedOnlyFilter].filter(isDefined),
  );

  return (direction: 'previous' | 'next') => {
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
      listQuery,
      adjacentQuery: {
        ...listQuery,
        filter: combineFilters(
          [parentViewFilter, cursorFilter].filter(isDefined),
        ),
        skip: loadingCurrentRecord || !isDefined(cursorFilter),
        fetchPolicy: 'network-only' as const,
      },
    };
  };
};
