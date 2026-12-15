import { type ObservableQuery } from '@apollo/client';
import { captureException } from '@sentry/react';
import { capitalize, isDefined } from 'twenty-shared/utils';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { type RecordGqlOperationFindManyResult } from '@/object-record/graphql/types/RecordGqlOperationFindManyResult';
import { fetchRecordConnectionInChunks } from '@/object-record/utils/fetchRecordConnectionInChunks';

type FindManyRecordsQuery = ObservableQuery<RecordGqlOperationFindManyResult>;

export const useRefetchFindManyRecords = ({
  objectMetadataNamePlural,
  recordIndexId,
}: {
  objectMetadataNamePlural: string;
  recordIndexId?: string;
}) => {
  const apolloCoreClient = useApolloCoreClient();

  const refetchLoadedPages = async ({
    observableQuery,
    recordCount,
  }: {
    observableQuery: FindManyRecordsQuery;
    recordCount: number;
  }) => {
    const { query, variables } = observableQuery;
    const connection = await fetchRecordConnectionInChunks({
      recordCount,
      lastCursor: variables.lastCursor,
      fetchChunk: async ({ limit, lastCursor }) => {
        const { data } =
          await apolloCoreClient.query<RecordGqlOperationFindManyResult>({
            query,
            variables: { ...variables, limit, lastCursor },
            fetchPolicy: 'no-cache',
          });

        return data?.[objectMetadataNamePlural];
      },
    });

    if (isDefined(connection)) {
      apolloCoreClient.cache.updateQuery<RecordGqlOperationFindManyResult>(
        { query, variables },
        (current) =>
          current?.[objectMetadataNamePlural]?.edges.length === recordCount
            ? { [objectMetadataNamePlural]: connection }
            : undefined,
      );
    }
  };

  const refetchFindManyRecords = async () => {
    const findManyRecordsQueryName = `FindMany${capitalize(
      objectMetadataNamePlural,
    )}`;

    await apolloCoreClient.refetchQueries({
      include: [findManyRecordsQueryName],
      onQueryUpdated: (observableQuery: FindManyRecordsQuery) => {
        const { options, variables } = observableQuery;

        if (
          options.fetchPolicy === 'standby' ||
          (isDefined(recordIndexId) &&
            options.context?.recordIndexId !== recordIndexId)
        ) {
          return false;
        }

        if (!options.context?.shouldPreserveLoadedPages) {
          return true;
        }

        const recordCount =
          observableQuery.getCurrentResult().data?.[objectMetadataNamePlural]
            ?.edges?.length ?? 0;

        if (!isDefined(variables.limit) || recordCount <= variables.limit) {
          return true;
        }

        return refetchLoadedPages({ observableQuery, recordCount }).catch(
          (error) => {
            captureException(error);
          },
        );
      },
    });
  };

  return {
    refetchFindManyRecords,
  };
};
