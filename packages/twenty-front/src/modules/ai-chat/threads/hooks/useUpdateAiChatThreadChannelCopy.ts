import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type AiChatThreadChannelCopyChange } from '@/ai-chat/threads/types/AiChatThreadChannelCopyChange';
import { buildOptimisticAiChatThreadChannelCopy } from '@/ai-chat/threads/utils/buildOptimisticAiChatThreadChannelCopy';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { UpdateAgentChatThreadChannelInboxStateDocument } from '~/generated-metadata/graphql';

export const useUpdateAiChatThreadChannelCopy = () => {
  const client = useApolloClient();
  const store = useStore();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();

  const updateAiChatThreadChannelCopy = useCallback(
    async ({
      threadIds,
      change,
    }: {
      threadIds: string[];
      change: AiChatThreadChannelCopyChange;
    }) => {
      const optimisticChannelCopy =
        buildOptimisticAiChatThreadChannelCopy(change);
      const optimisticUpdates = threadIds
        .filter((threadId) =>
          isDefined(
            store.get(
              aiChatThreadRecordFamilySelector.selectorFamily(threadId),
            ),
          ),
        )
        .map((threadId) =>
          applyOptimisticAiChatThreadUpdate({
            id: threadId,
            ...optimisticChannelCopy,
          }),
        );

      try {
        await client.mutate({
          mutation: UpdateAgentChatThreadChannelInboxStateDocument,
          variables: {
            threadIds,
            action: change.action,
            snoozedUntil:
              'snoozedUntil' in change
                ? change.snoozedUntil.toISOString()
                : null,
          },
        });
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));

        for (const { rollback } of optimisticUpdates) {
          rollback();
        }
      }
    },
    [applyOptimisticAiChatThreadUpdate, client, enqueueToast, store],
  );

  return { updateAiChatThreadChannelCopy };
};
