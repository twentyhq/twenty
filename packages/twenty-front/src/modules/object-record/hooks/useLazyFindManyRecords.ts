import { useLazyQuery } from '@apollo/client/react';
import { useCallback, useMemo } from 'react';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { getRecordsFromRecordConnection } from '@/object-record/cache/utils/getRecordsFromRecordConnection';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { type UseFindManyRecordsParams } from '@/object-record/hooks/useFindManyRecords';
import { useFindManyRecordsQuery } from '@/object-record/hooks/useFindManyRecordsQuery';
import { useHandleFindManyRecordsError } from '@/object-record/hooks/useHandleFindManyRecordsError';
import { useLazyFetchMoreRecordsWithPagination } from '@/object-record/hooks/useLazyFetchMoreRecordsWithPagination';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { getQueryIdentifier } from '@/object-record/utils/getQueryIdentifier';
import { syncFindManyRecordsPagination } from '@/object-record/utils/syncFindManyRecordsPagination';
import { QUERY_DEFAULT_LIMIT_RECORDS } from 'twenty-shared/constants';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
} from 'twenty-shared/utils';
import { useStore } from 'jotai';

type UseLazyFindManyRecordsParams<T> = Omit<
  UseFindManyRecordsParams<T>,
  'skip' | 'onCompleted' | 'onError'
> & {
  shouldToastOnError?: boolean;
};

export const useLazyFindManyRecords = <T extends ObjectRecord = ObjectRecord>({
  objectNameSingular,
  filter,
  orderBy,
  limit = QUERY_DEFAULT_LIMIT_RECORDS,
  recordGqlFields,
  fetchPolicy = 'cache-first',
  shouldToastOnError = true,
}: UseLazyFindManyRecordsParams<T>) => {
  const store = useStore();
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });

  const apolloCoreClient = useApolloCoreClient();

  const { findManyRecordsQuery, relationsWithArgumentsVariables } =
    useFindManyRecordsQuery({
      objectNameSingular,
      recordGqlFields,
    });

  const { handleFindManyRecordsError } = useHandleFindManyRecordsError({
    objectMetadataItem,
  });

  const queryIdentifier = getQueryIdentifier({
    objectNameSingular,
    filter,
    orderBy,
    limit,
  });

  const objectPermissions = useObjectPermissionsForObject(
    objectMetadataItem.id,
  );

  const hasReadPermission = canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions: objectPermissions,
    operationType: 'read',
  });

  const defaultVariables = useMemo(
    () => ({
      filter,
      limit,
      orderBy,
      ...relationsWithArgumentsVariables,
    }),
    [filter, limit, orderBy, relationsWithArgumentsVariables],
  );

  const [findManyRecords, { data, error, fetchMore }] =
    useLazyQuery<RecordGqlOperationFindManyResult>(findManyRecordsQuery, {
      fetchPolicy,
      client: apolloCoreClient,
    });

  const { fetchMoreRecordsLazy } = useLazyFetchMoreRecordsWithPagination<T>({
    objectNameSingular,
    filter,
    orderBy,
    limit,
    fetchMore,
    data: data as RecordGqlOperationFindManyResult | undefined,
    error,
    objectMetadataItem,
    shouldToastOnError,
  });

  const findManyRecordsLazy = useCallback(async () => {
    if (!hasReadPermission) {
      syncFindManyRecordsPagination({
        store,
        queryIdentifier,
        recordConnection: undefined,
        limit,
      });

      return {
        data: null,
        records: null,
        totalCount: 0,
        hasNextPage: false,
        error: undefined,
      };
    }

    // In Apollo v4, useLazyQuery's execute aborts in-flight queries when
    // the query document changes (e.g. metadata/permissions loading).
    // Calling .retain() keeps the query running to completion even if
    // the ObservableQuery is updated, preventing AbortError rejections.
    const result = await findManyRecords({
      variables: defaultVariables,
    }).retain();

    if (isDefined(result?.error) && shouldToastOnError) {
      handleFindManyRecordsError(result.error);
    }

    const recordConnection = result.data?.[objectMetadataItem.namePlural];

    syncFindManyRecordsPagination({
      store,
      queryIdentifier,
      recordConnection,
      limit,
    });

    const records = getRecordsFromRecordConnection({
      recordConnection: {
        edges: recordConnection?.edges ?? [],
        pageInfo: recordConnection?.pageInfo ?? {
          hasNextPage: false,
          hasPreviousPage: false,
          startCursor: '',
          endCursor: '',
        },
      },
    });

    return {
      data: result.data,
      records,
      totalCount: recordConnection?.totalCount ?? 0,
      hasNextPage: recordConnection?.pageInfo?.hasNextPage ?? false,
      error: result?.error,
    };
  }, [
    hasReadPermission,
    limit,
    findManyRecords,
    defaultVariables,
    objectMetadataItem.namePlural,
    queryIdentifier,
    handleFindManyRecordsError,
    shouldToastOnError,
    store,
  ]);

  return {
    findManyRecordsLazy,
    fetchMoreRecordsLazy,
    queryIdentifier,
  };
};
