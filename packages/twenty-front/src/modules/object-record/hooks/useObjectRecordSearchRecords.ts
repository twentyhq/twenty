import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { MAX_SEARCH_RESULTS } from '@/command-menu/constants/MaxSearchResults';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useDoObjectMetadataItemsExist } from '@/object-metadata/hooks/useDoObjectMetadataItemsExist';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isSearchQueryWaitingForData } from '@/object-record/utils/isSearchQueryWaitingForData';
import { mergeSearchFetchMoreResult } from '@/object-record/utils/mergeSearchFetchMoreResult';
import { NetworkStatus, type WatchQueryFetchPolicy } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';
import {
  type ObjectRecordFilterInput,
  SearchDocument,
} from '~/generated/graphql';

// maybe we should look at ObjectMetadataItemIdentifier to update the API even though there are many location to update
type UseSearchRecordsParams = {
  objectNameSingulars: string[];
  limit?: number;
  onError?: (error?: Error) => void;
  skip?: boolean;
  fetchPolicy?: WatchQueryFetchPolicy;
  searchInput?: string;
  filter?: ObjectRecordFilterInput;
};

export const useObjectRecordSearchRecords = ({
  objectNameSingulars,
  searchInput,
  limit,
  skip,
  filter,
  fetchPolicy,
}: UseSearchRecordsParams) => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const areDefined = useDoObjectMetadataItemsExist(objectNameSingulars);

  const apolloCoreClient = useApolloCoreClient();

  const {
    data,
    dataState,
    loading,
    error,
    previousData,
    fetchMore,
    networkStatus,
    observable,
  } = useQuery(SearchDocument, {
    skip:
      skip || !areDefined || !currentWorkspaceMember || !isDefined(searchInput),
    variables: {
      searchInput: searchInput ?? '',
      limit: limit ?? MAX_SEARCH_RESULTS,
      filter: filter ?? {},
      includedObjectNameSingulars: objectNameSingulars,
    },
    fetchPolicy: fetchPolicy,
    client: apolloCoreClient,
  });

  const isWaitingForData = isSearchQueryWaitingForData({ loading, dataState });

  const effectiveData = isWaitingForData ? previousData : data;

  const searchRecords = useMemo(
    () => effectiveData?.search?.edges?.map((edge) => edge.node) || [],
    [effectiveData],
  );

  const pageInfo = effectiveData?.search?.pageInfo;
  const hasNextPage = pageInfo?.hasNextPage ?? false;

  const fetchMoreRecords = async () => {
    if (!hasNextPage || isWaitingForData) {
      return;
    }

    await fetchMore({
      variables: { after: pageInfo?.endCursor },
      updateQuery: (previousResult, { fetchMoreResult, variables }) =>
        mergeSearchFetchMoreResult({
          previousResult,
          fetchMoreResult,
          requestVariables: variables,
          currentVariables: observable.variables,
        }),
    });
  };

  return {
    searchRecords,
    loading: isWaitingForData,
    error,
    hasNextPage,
    fetchMoreRecords,
    isFetchingMoreRecords: networkStatus === NetworkStatus.fetchMore,
  };
};
