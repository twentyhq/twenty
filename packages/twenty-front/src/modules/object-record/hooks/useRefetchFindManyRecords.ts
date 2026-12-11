import { type ObservableQuery } from '@apollo/client';
import { isNumber } from '@sniptt/guards';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';
import { capitalize, isDefined } from 'twenty-shared/utils';

export const useRefetchFindManyRecords = ({
  objectMetadataNamePlural,
}: {
  objectMetadataNamePlural: string;
}) => {
  const apolloCoreClient = useApolloCoreClient();

  const refetchLoadedRecords = async ({
    observableQuery,
    loadedRecordCount,
  }: {
    observableQuery: ObservableQuery<RecordGqlOperationFindManyResult>;
    loadedRecordCount: number;
  }) => {
    const recordConnection = await fetchRecordConnectionInChunks({
      apolloClient: apolloCoreClient,
      query: observableQuery.query,
      variables: observableQuery.variables,
      objectMetadataNamePlural,
      recordCount: loadedRecordCount,
    });

    if (!isDefined(recordConnection)) {
      return;
    }

    apolloCoreClient.writeQuery({
      query: observableQuery.query,
      variables: observableQuery.variables,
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

        const loadedRecordCount =
          observableQuery.getCurrentResult().data?.[objectMetadataNamePlural]
            ?.edges?.length;
        const firstPageRecordCount = observableQuery.variables.limit;

        const hasLoadedMoreThanFirstPage =
          isNumber(loadedRecordCount) &&
          isNumber(firstPageRecordCount) &&
          loadedRecordCount > firstPageRecordCount;

        if (!hasLoadedMoreThanFirstPage) {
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
