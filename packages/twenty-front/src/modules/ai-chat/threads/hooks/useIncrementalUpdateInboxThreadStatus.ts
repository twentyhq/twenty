import {
  type RecordGqlOperationFilter,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { useUpdateInboxThreadStatus } from '@/ai-chat/threads/hooks/useUpdateInboxThreadStatus';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { useIncrementalFetchAndMutateRecords } from '@/object-record/hooks/useIncrementalFetchAndMutateRecords';
import { useRefetchAggregateQueries } from '@/object-record/hooks/useRefetchAggregateQueries';
import { useRefetchFindManyRecords } from '@/object-record/hooks/useRefetchFindManyRecords';
import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useIncrementalUpdateInboxThreadStatus = ({
  filter,
}: {
  filter: RecordGqlOperationFilter;
}) => {
  const { updateInboxThreadStatus } = useUpdateInboxThreadStatus();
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

  const incrementalUpdateInboxThreadStatus = async ({
    action,
    isInChannel,
  }: {
    action: AgentChatInboxAction;
    isInChannel: boolean;
  }) => {
    try {
      await incrementalFetchAndMutate(({ recordIds }) =>
        updateInboxThreadStatus({ threadIds: recordIds, action, isInChannel }),
      );
    } finally {
      await refetchFindManyRecords();
      await refetchAggregateQueries({
        objectMetadataNamePlural: StandardObjectNamePlural.InboxThread,
      });
    }
  };

  return { incrementalUpdateInboxThreadStatus };
};
