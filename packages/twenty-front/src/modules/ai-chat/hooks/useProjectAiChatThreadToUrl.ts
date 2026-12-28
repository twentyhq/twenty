import { useStore } from 'jotai';
import { useCallback, useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useNavigateToAiChatRoute } from '@/ai-chat/hooks/useNavigateToAiChatRoute';
import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getAiChatPagePath } from '@/ai-chat/utils/getAiChatPagePath';
import { getAiChatPanePathname } from '@/ai-chat/utils/getAiChatPanePathname';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { getCurrentHistoryEntryState } from '~/utils/getCurrentHistoryEntryState';
import { isInboxPath } from '~/utils/isInboxPath';
import { isAiModePath } from '~/utils/isAiModePath';

export const useProjectAiChatThreadToUrl = () => {
  const navigateToAiChatRoute = useNavigateToAiChatRoute();
  const pane = useContext(PaneContext);
  const store = useStore();

  const projectAiChatThreadToUrl = useCallback(
    (threadId: string) => {
      const pathname = getAiChatPanePathname(pane);

      if (!isAiModePath(pathname)) {
        return;
      }

      const isNewChat = threadId === store.get(newAiChatThreadIdState.atom);
      const destination = {
        isInbox: isInboxPath(pathname),
        threadId: isNewChat ? null : threadId,
      };
      const options = { replace: true, state: getCurrentHistoryEntryState() };

      if (isDefined(pane)) {
        pane.openInSamePane({ to: getAiChatPagePath(destination), options });

        return;
      }

      navigateToAiChatRoute({ ...destination, options });
    },
    [navigateToAiChatRoute, pane, store],
  );

  return { projectAiChatThreadToUrl };
};
