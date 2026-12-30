import { type ApolloClient, type OperationVariables } from '@apollo/client';
import { type DocumentNode } from 'graphql';
import { QUERY_MAX_RECORDS } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';

type ReloadLoadedFindManyRecordsArgs = {
  apolloClient: ApolloClient;
  findManyRecordsQuery: DocumentNode;
  findManyRecordsVariables: OperationVariables & { limit: number };
  objectNamePlural: string;
};

// TODO(@bosiraphael): remove with InboxThreadListReloadEffect, its only user, unless live record lists reuse it
export const reloadLoadedFindManyRecords = async ({
  apolloClient,
  findManyRecordsQuery,
  findManyRecordsVariables,
  objectNamePlural,
}: ReloadLoadedFindManyRecordsArgs): Promise<void> => {
  const readLoadedRecordCount = () =>
    apolloClient.readQuery<RecordGqlOperationFindManyResult>({
      query: findManyRecordsQuery,
      variables: findManyRecordsVariables,
    })?.[objectNamePlural]?.edges.length ?? 0;

  const loadedRecordCountBeforeReload = readLoadedRecordCount();

  const { data: reloadedData } =
    await apolloClient.query<RecordGqlOperationFindManyResult>({
      query: findManyRecordsQuery,
      variables: {
        ...findManyRecordsVariables,
        limit: Math.min(
          Math.max(
            loadedRecordCountBeforeReload,
            findManyRecordsVariables.limit,
          ),
          QUERY_MAX_RECORDS,
        ),
      },
      fetchPolicy: 'no-cache',
    });

  const hasLoadedMoreRecordsDuringReload =
    readLoadedRecordCount() > loadedRecordCountBeforeReload;

  if (hasLoadedMoreRecordsDuringReload) {
    return reloadLoadedFindManyRecords({
      apolloClient,
      findManyRecordsQuery,
      findManyRecordsVariables,
      objectNamePlural,
    });
  }

  if (isDefined(reloadedData)) {
    apolloClient.writeQuery({
      query: findManyRecordsQuery,
      variables: findManyRecordsVariables,
      data: reloadedData,
    });
  }
};
