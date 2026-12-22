import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useSelectAiChatThread } from '@/ai-chat/hooks/useSelectAiChatThread';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getCurrentAiChatPageThreadId } from '@/ai-chat/utils/getCurrentAiChatPageThreadId';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';
import { PaneContext } from '@/pane-page/contexts/PaneContext';

export const useSelectAiChatThreadFromNewChat = ({
  isRecordPage = false,
}: { isRecordPage?: boolean } = {}) => {
  const store = useStore();
  const pane = useContext(PaneContext);
  const navigate = useNavigate();
  const { selectAiChatThread } = useSelectAiChatThread();

  const selectAiChatThreadFromNewChat = useCallback(
    (threadId: string) => {
      const newThreadId = store.get(newAiChatThreadIdState.atom);

      if (
        !isRecordPage &&
        getCurrentAiChatPageThreadId(store) === newThreadId
      ) {
        selectAiChatThread(threadId);
      }

      if (!isRecordPage || threadId === newThreadId) {
        return;
      }

      const to = getRecordShowPagePath({
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        recordId: threadId,
      });

      if (isDefined(pane)) {
        pane.openInSamePane({ to, options: { replace: true } });
        return;
      }

      navigate(to, { replace: true });
    },
    [store, isRecordPage, selectAiChatThread, pane, navigate],
  );

  return { selectAiChatThreadFromNewChat };
};
