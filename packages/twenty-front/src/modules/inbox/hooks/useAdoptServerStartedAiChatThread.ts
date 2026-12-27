import { useStore } from 'jotai';
import { useCallback } from 'react';

import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { useApplyAiChatThreadUpdate } from '@/ai-chat/threads/hooks/useApplyAiChatThreadUpdate';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getAiChatReplyStatusUnlessStreaming } from '@/ai-chat/utils/getAiChatReplyStatusUnlessStreaming';

export const useAdoptServerStartedAiChatThread = () => {
  const store = useStore();
  const { applyAiChatThreadUpdate } = useApplyAiChatThreadUpdate();
  const { refreshAiChatThreadPermissions } =
    useRefreshAiChatThreadPermissions();

  const adoptServerStartedAiChatThread = useCallback(
    ({
      thread,
      isFirstTurnStarted,
    }: {
      thread: Pick<
        AiChatThreadRecord,
        'id' | 'title' | 'createdAt' | 'updatedAt'
      >;
      isFirstTurnStarted: boolean;
    }) => {
      applyAiChatThreadUpdate({
        id: thread.id,
        title: thread.title,
        createdAt: thread.createdAt,
        updatedAt: thread.updatedAt,
        deletedAt: null,
      });
      void refreshAiChatThreadPermissions([thread.id]);

      if (isFirstTurnStarted) {
        store.set(
          aiChatThreadReplyStatusFamilyState.atomFamily({
            threadId: thread.id,
          }),
          getAiChatReplyStatusUnlessStreaming('awaiting-first-chunk'),
        );
      }
    },
    [applyAiChatThreadUpdate, refreshAiChatThreadPermissions, store],
  );

  return { adoptServerStartedAiChatThread };
};
