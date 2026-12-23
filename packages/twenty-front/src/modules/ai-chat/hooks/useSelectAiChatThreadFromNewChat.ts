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
  isInboxThreadRecordPage = false,
}: { isInboxThreadRecordPage?: boolean } = {}) => {
  const store = useStore();
  const pane = useContext(PaneContext);
  const navigate = useNavigate();
  const { selectAiChatThread } = useSelectAiChatThread();

  const selectAiChatThreadFromNewChat = useCallback(
    (threadId: string) => {
      const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);

      if (
        !isInboxThreadRecordPage &&
        getCurrentAiChatPageThreadId(store) === newAiChatThreadId
      ) {
        selectAiChatThread(threadId);
      }

      if (!isInboxThreadRecordPage || threadId === newAiChatThreadId) {
        return;
      }

      const inboxThreadRecordPagePath = getRecordShowPagePath({
        objectNameSingular: StandardObjectNameSingular.InboxThread,
        recordId: threadId,
      });

      if (isDefined(pane)) {
        pane.openInSamePane({
          to: inboxThreadRecordPagePath,
          options: { replace: true },
        });
        return;
      }

      navigate(inboxThreadRecordPagePath, { replace: true });
    },
    [store, isInboxThreadRecordPage, selectAiChatThread, pane, navigate],
  );

  return { selectAiChatThreadFromNewChat };
};
