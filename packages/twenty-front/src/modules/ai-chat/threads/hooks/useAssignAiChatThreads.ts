import { useApolloClient } from '@apollo/client/react';
import { useCallback } from 'react';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { DEFAULT_MUTATION_BATCH_SIZE } from '@/object-record/constants/DefaultMutationBatchSize';
import { AssignAgentChatThreadDocument } from '~/generated-metadata/graphql';
import { arrayToChunks } from '~/utils/array/arrayToChunks';

export const useAssignAiChatThreads = () => {
  const apolloClient = useApolloClient();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();

  const assignAiChatThreads = useCallback(
    async ({
      threadIds,
      assigneeWorkspaceMemberId,
    }: {
      threadIds: string[];
      assigneeWorkspaceMemberId: string | null;
    }) => {
      for (const threadIdsChunk of arrayToChunks(
        threadIds,
        DEFAULT_MUTATION_BATCH_SIZE,
      )) {
        await Promise.all(
          threadIdsChunk.map(async (threadId) => {
            const { rollback } = applyOptimisticAiChatThreadUpdate({
              id: threadId,
              assigneeId: assigneeWorkspaceMemberId,
            });

            try {
              await apolloClient.mutate({
                mutation: AssignAgentChatThreadDocument,
                variables: { threadId, assigneeWorkspaceMemberId },
              });
            } catch (error) {
              rollback();
              enqueueToast(getToastOptionsFromError({ error }));
            }
          }),
        );
      }
    },
    [apolloClient, applyOptimisticAiChatThreadUpdate, enqueueToast],
  );

  return { assignAiChatThreads };
};
