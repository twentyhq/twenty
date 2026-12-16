import { useApolloClient } from '@apollo/client/react';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { type RecordGqlOperationFilter } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type AiChatThreadChannelCopyChange } from '@/ai-chat/threads/types/AiChatThreadChannelCopyChange';
import { buildAiChatThreadChannelCopyUpdate } from '@/ai-chat/threads/utils/buildAiChatThreadChannelCopyUpdate';
import { getInboxThreadActionResultOrThrow } from '@/ai-chat/threads/utils/getInboxThreadActionResultOrThrow';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import {
  AgentChatInboxActionTarget,
  UpdateAgentChatThreadChannelInboxStateDocument,
  UpdateAgentChatThreadInboxStateByFilterDocument,
} from '~/generated-metadata/graphql';

export const useUpdateAiChatThreadChannelCopy = () => {
  const client = useApolloClient();
  const store = useStore();
  const { enqueueToast } = useToast();
  const { applyOptimisticAiChatThreadUpdate } =
    useApplyOptimisticAiChatThreadUpdate();

  const updateAiChatThreadChannelCopy = useCallback(
    async ({
      threadIds,
      filter,
      change,
    }: {
      threadIds: string[];
      filter?: RecordGqlOperationFilter;
      change: AiChatThreadChannelCopyChange;
    }) => {
      const { variables, optimisticUpdates } =
        buildAiChatThreadChannelCopyUpdate({
          threadIds,
          change,
          now: new Date(),
          isThreadLoaded: (threadId) =>
            isDefined(
              store.get(
                aiChatThreadRecordFamilySelector.selectorFamily(threadId),
              ),
            ),
        });
      const appliedUpdates = optimisticUpdates.map(
        applyOptimisticAiChatThreadUpdate,
      );

      try {
        if (isDefined(filter)) {
          const { data } = await client.mutate({
            mutation: UpdateAgentChatThreadInboxStateByFilterDocument,
            variables: {
              filter,
              action: variables.action,
              target: AgentChatInboxActionTarget.CHANNEL,
              snoozedUntil: variables.snoozedUntil,
            },
          });
          getInboxThreadActionResultOrThrow(data);

          return;
        }

        await client.mutate({
          mutation: UpdateAgentChatThreadChannelInboxStateDocument,
          variables,
        });
      } catch (error) {
        enqueueToast(getToastOptionsFromError({ error }));

        for (const { rollback } of appliedUpdates) {
          rollback();
        }
      }
    },
    [applyOptimisticAiChatThreadUpdate, client, enqueueToast, store],
  );

  return { updateAiChatThreadChannelCopy };
};
