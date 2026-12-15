import { type ObservableQuery } from '@apollo/client';
import { useStore } from 'jotai';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { hasFetchedMoreRecordsFamilyState } from '@/object-record/states/hasFetchedMoreRecordsFamilyState';
import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';
import { getFindManyRecordsRefetchStrategy } from '@/object-record/utils/getFindManyRecordsRefetchStrategy';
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

  const refetchFindManyRecords = async () => {
    const findManyRecordsQueryName = `FindMany${capitalize(
      objectMetadataNamePlural,
    )}`;

    await apolloCoreClient.refetchQueries({
      include: [findManyRecordsQueryName],
      onQueryUpdated: (observableQuery: FindManyRecordsObservableQuery) => {
        const { variables } = observableQuery;
        const queryIdentifier = getQueryIdentifier({
          objectNameSingular: objectMetadataNameSingular,
          filter: variables.filter,
          orderBy: variables.orderBy,
          limit: variables.limit,
        });

        const strategy = getFindManyRecordsRefetchStrategy({
          fetchPolicy: observableQuery.options.fetchPolicy,
          loadedRecordCount: getCachedRecordCount(observableQuery),
          firstPageRecordCount: variables.limit,
          hasFetchedMoreRecords: store.get(
            hasFetchedMoreRecordsFamilyState.atomFamily(queryIdentifier),
          ),
        });

        if (strategy.type === 'skip') {
          return false;
        }

        if (strategy.type === 'first-page') {
          return true;
        }

        return refetchLoadedRecords({
          observableQuery,
          loadedRecordCount: strategy.recordCount,
        });
      },
    });
  };

  return {
    refetchFindManyRecords,
  };
};
