import { useStore } from 'jotai';
import { useCallback } from 'react';

import { aiChatThreadReplyStatusFamilyState } from '@/ai-chat/states/reply/aiChatThreadReplyStatusFamilyState';
import { useRefreshAiChatThreadPermissions } from '@/ai-chat/threads/hooks/useRefreshAiChatThreadPermissions';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { getAiChatReplyStatusUnlessStreaming } from '@/ai-chat/utils/getAiChatReplyStatusUnlessStreaming';
import { useAddInboxThread } from '@/inbox/hooks/useAddInboxThread';

export const useAdoptServerStartedAiChatThread = () => {
  const store = useStore();
  const { addInboxThread } = useAddInboxThread();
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
      addInboxThread({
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
    [addInboxThread, refreshAiChatThreadPermissions, store],
  );

  return { adoptServerStartedAiChatThread };
};
