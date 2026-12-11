import {
  type DocumentNode,
  type ObservableQuery,
  type OperationVariables,
} from '@apollo/client';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';
import { getLoadedRecordCountWhenPastFirstPage } from '@/object-record/utils/getLoadedRecordCountWhenPastFirstPage';
import { capitalize, isDefined } from 'twenty-shared/utils';

export const useRefetchFindManyRecords = ({
  objectMetadataNamePlural,
}: {
  objectMetadataNamePlural: string;
}) => {
  const apolloCoreClient = useApolloCoreClient();

  const refetchLoadedRecords = async ({
    query,
    variables,
    loadedRecordCount,
  }: {
    query: DocumentNode;
    variables: OperationVariables;
    loadedRecordCount: number;
  }) => {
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

    if (!isDefined(recordConnection)) {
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
      onQueryUpdated: (
        observableQuery: ObservableQuery<RecordGqlOperationFindManyResult>,
      ) => {
        if (observableQuery.options.fetchPolicy === 'standby') {
          return false;
        }

        const { query, variables } = observableQuery;

        const loadedRecordCount = getLoadedRecordCountWhenPastFirstPage({
          recordConnection:
            observableQuery.getCurrentResult().data?.[objectMetadataNamePlural],
          firstPageRecordCount: variables.limit,
        });

        if (!isDefined(loadedRecordCount)) {
          return true;
        }

        return refetchLoadedRecords({ query, variables, loadedRecordCount });
      },
    });
  };

  return {
    refetchFindManyRecords,
  };
};
