import { type RecordGqlOperationFilter } from 'twenty-shared/types';

import { useIncrementalFetchAndMutateInboxThreads } from '@/ai-chat/threads/hooks/useIncrementalFetchAndMutateInboxThreads';
import { useUpdateInboxThreadStatus } from '@/ai-chat/threads/hooks/useUpdateInboxThreadStatus';
import { type AgentChatInboxAction } from '~/generated-metadata/graphql';

export const useIncrementalUpdateInboxThreadStatus = ({
  filter,
}: {
  filter: RecordGqlOperationFilter;
}) => {
  const { updateInboxThreadStatus } = useUpdateInboxThreadStatus();
  const { incrementalFetchAndMutateInboxThreads } =
    useIncrementalFetchAndMutateInboxThreads({ filter });

  const incrementalUpdateInboxThreadStatus = ({
    action,
    isInChannel,
  }: {
    action: AgentChatInboxAction;
    isInChannel: boolean;
  }) =>
    incrementalFetchAndMutateInboxThreads((threadIds) =>
      updateInboxThreadStatus({ threadIds, action, isInChannel }),
    );

  return { incrementalUpdateInboxThreadStatus };
};
