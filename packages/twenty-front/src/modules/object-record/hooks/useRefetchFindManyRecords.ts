import { type ObservableQuery, type OperationVariables } from '@apollo/client';
import { useStore } from 'jotai';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { hasFetchedMoreRecordsFamilyState } from '@/object-record/states/hasFetchedMoreRecordsFamilyState';
import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';
import { getLoadedRecordCountWhenPastFirstPage } from '@/object-record/utils/getLoadedRecordCountWhenPastFirstPage';
import { getQueryIdentifier } from '@/object-record/utils/getQueryIdentifier';
import { capitalize, isDefined } from 'twenty-shared/utils';

type FindManyRecordsObservableQuery =
  ObservableQuery<RecordGqlOperationFindManyResult>;

export const useRefetchFindManyRecords = ({
  objectMetadataNameSingular,
  objectMetadataNamePlural,
}: {
  objectMetadataNameSingular: string;
  objectMetadataNamePlural: string;
}) => {
  const apolloCoreClient = useApolloCoreClient();
  const store = useStore();

  const getCachedRecordCount = (
    observableQuery: FindManyRecordsObservableQuery,
  ) =>
    observableQuery.getCurrentResult().data?.[objectMetadataNamePlural]?.edges
      ?.length;

  const refetchLoadedRecords = async ({
    observableQuery,
    loadedRecordCount,
  }: {
    observableQuery: FindManyRecordsObservableQuery;
    loadedRecordCount: number;
  }) => {
    const { query, variables } = observableQuery;

    const recordConnection = await fetchRecordConnectionInChunks({
      fetchRecordConnectionChunk: async ({ limit, lastCursor }) => {
        const { data } =
          await apolloCoreClient.query<RecordGqlOperationFindManyResult>({
            query,
            variables: { ...variables, limit, lastCursor },
            fetchPolicy: 'no-cache',
          });

        return data?.[objectMetadataNamePlural];
      },
      recordCount: loadedRecordCount,
      lastCursor: variables.lastCursor,
    });

    if (
      !isDefined(recordConnection) ||
      getCachedRecordCount(observableQuery) !== loadedRecordCount
    ) {
      return;
    }

    apolloCoreClient.writeQuery({
      query,
      variables,
      data: { [objectMetadataNamePlural]: recordConnection },
    });
  };

  const refetchFindManyRecords = async ({
    shouldRefetchQuery,
  }: {
    shouldRefetchQuery?: (queryVariables: OperationVariables) => boolean;
  } = {}) => {
    const findManyRecordsQueryName = `FindMany${capitalize(
      objectMetadataNamePlural,
    )}`;

    await apolloCoreClient.refetchQueries({
      include: [findManyRecordsQueryName],
      onQueryUpdated: (observableQuery: FindManyRecordsObservableQuery) => {
        if (observableQuery.options.fetchPolicy === 'standby') {
          return false;
        }

        const { variables } = observableQuery;

        if (isDefined(shouldRefetchQuery) && !shouldRefetchQuery(variables)) {
          return false;
        }

        const loadedRecordCount = getLoadedRecordCountWhenPastFirstPage({
          recordConnection:
            observableQuery.getCurrentResult().data?.[objectMetadataNamePlural],
          firstPageRecordCount: variables.limit,
          hasFetchedMoreRecords: store.get(
            hasFetchedMoreRecordsFamilyState.atomFamily(
              getQueryIdentifier({
                objectNameSingular: objectMetadataNameSingular,
                filter: variables.filter,
                orderBy: variables.orderBy,
                limit: variables.limit,
              }),
            ),
          ),
        });

        if (!isDefined(loadedRecordCount)) {
          return true;
        }

        return refetchLoadedRecords({ observableQuery, loadedRecordCount });
      },
    });
  };

  return {
    refetchFindManyRecords,
  };
};
