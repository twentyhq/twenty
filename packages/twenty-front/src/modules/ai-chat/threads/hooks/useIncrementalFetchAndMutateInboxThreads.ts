import {
  type RecordGqlOperationFilter,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { useIncrementalFetchAndMutateRecords } from '@/object-record/hooks/useIncrementalFetchAndMutateRecords';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';

export const useIncrementalFetchAndMutateInboxThreads = ({
  filter,
}: {
  filter: RecordGqlOperationFilter;
}) => {
  const { refetchAggregateQueries } = useRefetchAggregateQueries();
  const { refetchFindManyRecords } = useRefetchFindManyRecords({
    objectMetadataNamePlural: StandardObjectNamePlural.InboxThread,
  });
  const { incrementalFetchAndMutate } = useIncrementalFetchAndMutateRecords({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    filter,
    limit: DEFAULT_MUTATION_BATCH_SIZE,
    recordGqlFields: { id: true },
    fetchPolicy: 'network-only',
  });

  const incrementalFetchAndMutateInboxThreads = async (
    mutateInboxThreads: (threadIds: string[]) => Promise<void>,
  ) => {
    try {
      await incrementalFetchAndMutate(({ recordIds }) =>
        mutateInboxThreads(recordIds),
      );
    } finally {
      await refetchFindManyRecords();
      await refetchAggregateQueries({
        objectMetadataNamePlural: StandardObjectNamePlural.InboxThread,
      });
    }
  };

  return { incrementalFetchAndMutateInboxThreads };
};
