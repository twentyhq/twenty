import { useApolloClient } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { captureException } from '@/error-handler/utils/sentryReporter';
import { useStore } from 'jotai';
import { useCallback, useState } from 'react';
import { INBOX_THREAD_PARTICIPANTS_ADD_MAX_COUNT } from 'twenty-shared/ai';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { AddAgentChatThreadParticipantsDocument } from '~/generated-metadata/graphql';
import { arrayToChunks } from '~/utils/array/arrayToChunks';

export const useAddParticipantsToAiChatThread = () => {
  const { t } = useLingui();
  const apolloClient = useApolloClient();
  const store = useStore();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();
  const [isAdding, setIsAdding] = useState(false);

  const addParticipantsToAiChatThread = useCallback(
    async ({
      threadId,
      workspaceMemberIds,
    }: {
      threadId: string;
      workspaceMemberIds: string[];
    }): Promise<boolean> => {
      const applyWriters = (addedWorkspaceMemberIds: string[]) => {
        const writerWorkspaceMemberIds =
          store.get(aiChatThreadRecordFamilySelector.selectorFamily(threadId))
            ?.writerWorkspaceMemberIds ?? [];
        return applyOptimisticAiChatThreadUpdate({
          id: threadId,
          writerWorkspaceMemberIds: [
            ...new Set([
              ...writerWorkspaceMemberIds,
              ...addedWorkspaceMemberIds,
            ]),
          ],
        });
      };
      const { rollback } = applyWriters(workspaceMemberIds);
      const addedWorkspaceMemberIds: string[] = [];

      setIsAdding(true);

      try {
        for (const batch of arrayToChunks(
          workspaceMemberIds,
          INBOX_THREAD_PARTICIPANTS_ADD_MAX_COUNT,
        )) {
          const { data } = await apolloClient.mutate({
            mutation: AddAgentChatThreadParticipantsDocument,
            variables: { input: { threadId, workspaceMemberIds: batch } },
          });

          addedWorkspaceMemberIds.push(
            ...(data?.addAgentChatThreadParticipants ?? []),
          );
        }
      } catch (error) {
        if (addedWorkspaceMemberIds.length === 0) {
          rollback();
          enqueueToast(getToastOptionsFromError({ error }));

          return false;
        }

        if (!CombinedGraphQLErrors.is(error)) {
          captureException(error);
        }
      } finally {
        setIsAdding(false);
      }

      if (addedWorkspaceMemberIds.length < workspaceMemberIds.length) {
        rollback();
        applyWriters(addedWorkspaceMemberIds);
        enqueueToast({
          status: 'warning',
          children: t`Some members could not be added.`,
        });
      }

      return true;
    },
    [apolloClient, applyOptimisticAiChatThreadUpdate, enqueueToast, store, t],
  );

  return { addParticipantsToAiChatThread, isAdding };
};
