import { useApolloClient } from '@apollo/client/react';
import { t } from '@lingui/core/macro';
import { useStore } from 'jotai';
import { useCallback } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { CustomError, isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';

import { useApplyOptimisticAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyOptimisticAiChatThreadUpdate';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type AiChatThreadChannelCopyChange } from '@/ai-chat/threads/types/AiChatThreadChannelCopyChange';
import { buildAiChatThreadChannelCopyUpdate } from '@/ai-chat/threads/utils/buildAiChatThreadChannelCopyUpdate';
import { startAiChatThreadInboxCacheUpdate } from '@/ai-chat/threads/utils/startAiChatThreadInboxCacheUpdate';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { UpdateAgentChatThreadChannelInboxStateDocument } from '~/generated-metadata/graphql';

export const useUpdateAiChatThreadChannelCopy = () => {
  const client = useApolloClient();
  const { cache } = useApolloCoreClient();
  const { objectMetadataItems } = useObjectMetadataItems();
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

      const cacheUpdate = startAiChatThreadInboxCacheUpdate({
        cache,
        objectMetadataItems,
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        updates: optimisticUpdates,
      });

      try {
        const { data } = await client.mutate({
          mutation: UpdateAgentChatThreadChannelInboxStateDocument,
          variables,
        });

        if (!data?.updateAgentChatThreadChannelInboxState) {
          throw new CustomError(t`Could not confirm the inbox update.`);
        }

        cacheUpdate.commit();
      } catch (error) {
        cacheUpdate.rollback();
        enqueueToast(getToastOptionsFromError({ error }));

        for (const { rollback } of appliedUpdates) {
          rollback();
        }
      }
    },
    [
      applyOptimisticAiChatThreadUpdate,
      cache,
      client,
      enqueueToast,
      objectMetadataItems,
      store,
    ],
  );

  return { updateAiChatThreadChannelCopy };
};
