import { useCallback } from 'react';
import { StandardObjectNameSingular } from 'twenty-shared/types';

import { aiChatThreadAttentionInputUpdateCountState } from '@/ai-chat/threads/states/aiChatThreadAttentionInputUpdateCountState';
import { type AiChatThreadUpdate } from '@/ai-chat/threads/types/AiChatThreadUpdate';
import { isAiChatThreadAttentionInputUpdate } from '@/ai-chat/threads/utils/isAiChatThreadAttentionInputUpdate';
import { getObjectTypename } from '@/object-record/cache/utils/getObjectTypename';
import { useUpsertRecordsInStore } from '@/object-record/record-store/hooks/useUpsertRecordsInStore';
import { useStore } from 'jotai';

export const useApplyAiChatThreadUpdate = () => {
  const store = useStore();
  const { upsertRecordsInStore } = useUpsertRecordsInStore();

  const applyAiChatThreadUpdate = useCallback(
    (update: AiChatThreadUpdate) => {
      upsertRecordsInStore({
        partialRecords: [
          {
            __typename: getObjectTypename(
              StandardObjectNameSingular.AgentChatThread,
            ),
            ...update,
          },
        ],
      });

      if (isAiChatThreadAttentionInputUpdate(update)) {
        store.set(
          aiChatThreadAttentionInputUpdateCountState.atom,
          (updateCount) => updateCount + 1,
        );
      }
    },
    [store, upsertRecordsInStore],
  );

  return { applyAiChatThreadUpdate };
};
