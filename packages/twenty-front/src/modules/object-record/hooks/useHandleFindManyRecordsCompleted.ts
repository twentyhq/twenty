import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type OnFindManyRecordsCompleted } from '@/object-record/types/OnFindManyRecordsCompleted';
import { syncFindManyRecordsPagination } from '@/object-record/utils/syncFindManyRecordsPagination';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useStore } from 'jotai';

export const useHandleFindManyRecordsCompleted = <
  TRecord extends ObjectRecord,
>({
  limit,
  queryIdentifier,
  onCompleted,
  objectMetadataItem,
}: {
  limit: number;
  queryIdentifier: string;
  objectMetadataItem: Pick<EnrichedObjectMetadataItem, 'namePlural'>;
  onCompleted?: OnFindManyRecordsCompleted<TRecord>;
}) => {
  const store = useStore();
  const handleFindManyRecordsCompleted = useCallback(
    (data: RecordGqlOperationFindManyResult) => {
      const recordConnection = data[objectMetadataItem.namePlural];

      onCompleted?.(
        getRecordsFromRecordConnection<TRecord>({ recordConnection }),
        {
          pageInfo: recordConnection?.pageInfo,
          totalCount: recordConnection?.totalCount,
        },
      );

      if (isDefined(recordConnection)) {
        syncFindManyRecordsPagination({
          store,
          queryIdentifier,
          recordConnection,
          limit,
        });
      }
    },
    [limit, objectMetadataItem.namePlural, onCompleted, queryIdentifier, store],
  );

  return {
    handleFindManyRecordsCompleted,
  };
};
