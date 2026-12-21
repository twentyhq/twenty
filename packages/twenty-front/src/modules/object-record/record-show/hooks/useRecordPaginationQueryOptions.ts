import { type WatchQueryFetchPolicy } from '@apollo/client';
import { useParams } from 'react-router-dom';
import { doNotTranslate } from 'twenty-shared/i18n';
import { isNonEmptyString } from '@sniptt/guards';
import { CustomError, isDefined } from 'twenty-shared/utils';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getRecordPaginationQueries } from '@/object-record/record-show/utils/getRecordPaginationQueries';
import { extractOrderByFieldNames } from '@/object-record/graphql/utils/extractOrderByFieldNames';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { useQueryVariablesFromParentView } from '@/views/hooks/useQueryVariablesFromParentView';

export const useRecordPaginationQueryOptions = ({
  objectNameSingular: propsObjectNameSingular,
  objectRecordId: propsObjectRecordId,
  currentRecordFetchPolicy,
  shouldSkip,
}: {
  objectNameSingular: string;
  objectRecordId: string;
  currentRecordFetchPolicy?: WatchQueryFetchPolicy;
  shouldSkip?: boolean;
}) => {
  const {
    objectNameSingular: paramObjectNameSingular,
    objectRecordId: paramObjectRecordId,
  } = useParams();

  const objectNameSingular = propsObjectNameSingular || paramObjectNameSingular;
  const objectRecordId = propsObjectRecordId || paramObjectRecordId;

  if (
    !isNonEmptyString(objectNameSingular) ||
    !isNonEmptyString(objectRecordId)
  ) {
    throw new CustomError(
      doNotTranslate('Object name or record ID is missing for pagination'),
      'INVALID_RECORD_PAGINATION_TARGET',
    );
  }

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const { filter, orderBy, isSoftDeleteFilterActive } =
    useQueryVariablesFromParentView({
      objectMetadataItem,
    });

  const orderByGqlFields = extractOrderByFieldNames(orderBy);

  const {
    loading: isCurrentRecordLoading,
    error: currentRecordError,
    records: currentRecords,
    pageInfo,
  } = useFindManyRecords({
    filter: { id: { eq: objectRecordId } },
    orderBy,
    limit: 1,
    objectNameSingular,
    recordGqlFields: { ...orderByGqlFields, deletedAt: true },
    withSoftDeleted: true,
    fetchPolicy: currentRecordFetchPolicy,
    shouldIncludeTotalCount: false,
    skip: shouldSkip,
  });

  return (direction: 'previous' | 'next') =>
    getRecordPaginationQueries({
      direction,
      objectNameSingular,
      orderBy,
      filter,
      isSoftDeleteFilterActive,
      shouldSkip,
      cursor: pageInfo?.endCursor,
      currentRecord: isDefined(currentRecordError)
        ? undefined
        : currentRecords.find((record) => record.id === objectRecordId),
      isCurrentRecordLoading,
    });
};
