import { type WatchQueryFetchPolicy } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useEffect } from 'react';
import {
  canAccessThroughAllRecordsOrRlsPermission,
  isDefined,
} from 'twenty-shared/utils';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { type ObjectMetadataItemIdentifier } from '@/object-metadata/types/ObjectMetadataItemIdentifier';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { useFetchMoreRecordsWithPagination } from '@/object-record/hooks/useFetchMoreRecordsWithPagination';
import { useFindManyRecordsQuery } from '@/object-record/hooks/useFindManyRecordsQuery';
import { useHandleFindManyRecordsCompleted } from '@/object-record/hooks/useHandleFindManyRecordsCompleted';
import { useHandleFindManyRecordsError } from '@/object-record/hooks/useHandleFindManyRecordsError';
import { useObjectPermissionsForObject } from '@/object-record/hooks/useObjectPermissionsForObject';
import { type ObjectRecord } from '@/object-record/types/ObjectRecord';
import { type OnFindManyRecordsCompleted } from '@/object-record/types/OnFindManyRecordsCompleted';
import { getQueryIdentifier } from '@/object-record/utils/getQueryIdentifier';
import {
  type RecordGqlOperationFilter,
  type RecordGqlFields,
  type RecordGqlOperationVariables,
} from 'twenty-shared/types';

import {
  QUERY_DEFAULT_LIMIT_RECORDS,
  QUERY_MAX_RECORDS,
} from 'twenty-shared/constants';

export type UseFindManyRecordsParams<T> = ObjectMetadataItemIdentifier &
  RecordGqlOperationVariables & {
    onError?: (error?: Error) => void;
    onCompleted?: OnFindManyRecordsCompleted<T>;
    skip?: boolean;
    recordGqlFields?: RecordGqlFields;
    fetchPolicy?: WatchQueryFetchPolicy;
    shouldIncludeTotalCount?: boolean;
    withSoftDeleted?: boolean;
  };

export const useFindManyRecords = <T extends ObjectRecord = ObjectRecord>({
  objectNameSingular,
  filter,
  orderBy,
  skip,
  recordGqlFields,
  fetchPolicy,
  onError,
  onCompleted,
  cursorFilter,
  limit = QUERY_DEFAULT_LIMIT_RECORDS,
  shouldIncludeTotalCount,
  withSoftDeleted = false,
}: UseFindManyRecordsParams<T>) => {
  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular,
  });
  const apolloCoreClient = useApolloCoreClient();
  const { findManyRecordsQuery, relationsWithArgumentsVariables } =
    useFindManyRecordsQuery({
      objectNameSingular,
      recordGqlFields,
      cursorDirection: cursorFilter?.cursorDirection,
      shouldIncludeTotalCount,
    });

  const { handleFindManyRecordsError } = useHandleFindManyRecordsError({
    objectMetadataItem,
    handleError: onError,
  });

  const softDeleteFilter: RecordGqlOperationFilter = {
    or: [{ deletedAt: { is: 'NULL' } }, { deletedAt: { is: 'NOT_NULL' } }],
  };

  const withSoftDeleteFilter = withSoftDeleted
    ? {
        and: [...(filter ? [filter] : []), softDeleteFilter],
      }
    : filter;

  const queryIdentifier = getQueryIdentifier({
    objectNameSingular,
    filter: withSoftDeleteFilter,
    orderBy,
    limit,
  });

  const { handleFindManyRecordsCompleted } = useHandleFindManyRecordsCompleted({
    objectMetadataItem,
    queryIdentifier,
    onCompleted,
  });

  const objectPermissions = useObjectPermissionsForObject(
    objectMetadataItem.id,
  );

  const hasReadPermission = canAccessThroughAllRecordsOrRlsPermission({
    objectRecordsPermissions: objectPermissions,
    operationType: 'read',
  });

  const findManyRecordsVariables = {
    filter: withSoftDeleteFilter,
    orderBy,
    lastCursor: cursorFilter?.cursor ?? undefined,
    limit,
    ...relationsWithArgumentsVariables,
  };

  const { data, loading, error, fetchMore, refetch } =
    useQuery<RecordGqlOperationFindManyResult>(findManyRecordsQuery, {
      skip: skip || !isDefined(objectMetadataItem) || !hasReadPermission,
      variables: findManyRecordsVariables,
      fetchPolicy: fetchPolicy,
      client: apolloCoreClient,
    });

  // TODO: Refactor these useEffects to avoid unnecessary re-renders (see PR #18584 review)
  useEffect(() => {
    if (data) {
      handleFindManyRecordsCompleted(data);
    }
  }, [data, handleFindManyRecordsCompleted]);

  useEffect(() => {
    if (error) {
      handleFindManyRecordsError(error);
    }
  }, [error, handleFindManyRecordsError]);

  const { fetchMoreRecords, records, hasNextPage } =
    useFetchMoreRecordsWithPagination<T>({
      objectNameSingular,
      filter: withSoftDeleteFilter,
      orderBy,
      limit,
      fetchMore,
      data,
      error,
      objectMetadataItem,
    });

  // TODO(@bosiraphael): remove with InboxThreadListReloadEffect, its only caller, unless live record lists reuse it
  const reloadLoadedRecords = async (): Promise<void> => {
    const readLoadedRecordCount = () =>
      apolloCoreClient.readQuery<RecordGqlOperationFindManyResult>({
        query: findManyRecordsQuery,
        variables: findManyRecordsVariables,
      })?.[objectMetadataItem.namePlural]?.edges.length ?? 0;

    const loadedRecordCountBeforeReload = readLoadedRecordCount();

    const { data: reloadedData } =
      await apolloCoreClient.query<RecordGqlOperationFindManyResult>({
        query: findManyRecordsQuery,
        variables: {
          ...findManyRecordsVariables,
          limit: Math.min(
            Math.max(loadedRecordCountBeforeReload, limit),
            QUERY_MAX_RECORDS,
          ),
        },
        fetchPolicy: 'no-cache',
      });

    const hasLoadedMoreRecordsDuringReload =
      readLoadedRecordCount() > loadedRecordCountBeforeReload;

    if (hasLoadedMoreRecordsDuringReload) {
      return reloadLoadedRecords();
    }

    if (isDefined(reloadedData)) {
      apolloCoreClient.writeQuery({
        query: findManyRecordsQuery,
        variables: findManyRecordsVariables,
        data: reloadedData,
      });
    }
  };

  const pageInfo = data?.[objectMetadataItem.namePlural]?.pageInfo;

  const totalCount = data?.[objectMetadataItem.namePlural]?.totalCount;

  return {
    objectMetadataItem,
    records,
    totalCount,
    loading,
    error,
    fetchMoreRecords,
    queryIdentifier,
    hasNextPage,
    pageInfo,
    refetch,
    reloadLoadedRecords,
  };
};
