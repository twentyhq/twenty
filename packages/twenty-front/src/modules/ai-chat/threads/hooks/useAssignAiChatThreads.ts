import { useApolloClient } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { type InboxThreadActionInput } from '@/ai-chat/threads/types/InboxThreadActionInput';
import { getInboxThreadActionResultOrThrow } from '@/ai-chat/threads/utils/getInboxThreadActionResultOrThrow';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import {
  AssignAgentChatThreadDocument,
  AssignInboxThreadsByFilterDocument,
} from '~/generated-metadata/graphql';

export const useAssignAiChatThreads = () => {
  const apolloClient = useApolloClient();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();

  const assignAiChatThreads = useCallback(
    async ({
      threadIds,
      filter,
      assigneeWorkspaceMemberId,
    }: InboxThreadActionInput & {
      assigneeWorkspaceMemberId: string | null;
    }) => {
      if (!isDefined(filter)) {
        const [threadId] = threadIds;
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

        return;
      }

      try {
        const { data } = await apolloClient.mutate({
          mutation: AssignInboxThreadsByFilterDocument,
          variables: { filter, assigneeWorkspaceMemberId },
        });
        const skippedCount = getInboxThreadActionResultOrThrow(data);

        if (skippedCount === 0) {
          return;
        }

        enqueueToast({
          status: 'error',
          children: t`Some threads could not be reassigned because of their permissions.`,
        });
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));
      }
    },
    [apolloClient, applyOptimisticAiChatThreadUpdate, enqueueToast],
  );

  return { assignAiChatThreads };
};
