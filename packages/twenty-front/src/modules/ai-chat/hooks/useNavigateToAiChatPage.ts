import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { useStore } from 'jotai';
import { useContext } from 'react';

import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useNavigateToAiChatRoute } from '@/ai-chat/hooks/useNavigateToAiChatRoute';
import { getAiChatPagePath } from '@/ai-chat/utils/getAiChatPagePath';
import { getAiChatPagePanePosition } from '@/ai-chat/utils/getAiChatPagePanePosition';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { checkIfFeatureFlagIsEnabledOnWorkspace } from '@/workspace/utils/checkIfFeatureFlagIsEnabledOnWorkspace';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { isCurrentPathAiChatPage } from '~/utils/isCurrentPathAiChatPage';

export const useNavigateToAiChatPage = () => {
  const store = useStore();
  const pane = useContext(PaneContext);
  const navigateToAiChatRoute = useNavigateToAiChatRoute();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const navigateToAiChatPage = ({
    threadId,
  }: {
    threadId?: string | null;
  } = {}) => {
    if (
      store.get(isLayoutCustomizationModeEnabledState.atom) ||
      isCurrentPathAiChatPage()
    ) {
      return;
    }

    void closeSidePanelMenu();

    const newAiChatThreadId = store.get(newAiChatThreadIdState.atom);
    const isNewChat = threadId === newAiChatThreadId;
    const destination = {
      isInbox: checkIfFeatureFlagIsEnabledOnWorkspace(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        store.get(currentWorkspaceState.atom),
      ),
      threadId:
        isDefined(threadId) && isValidUuid(threadId) && !isNewChat
          ? threadId
          : null,
    };
    const options = {
      state: {
        returnLocation: `${window.location.pathname}${window.location.search}${window.location.hash}`,
      },
    };

    if (!isDefined(pane)) {
      navigateToAiChatRoute({ ...destination, options });

      return;
    }

    const aiChatPage = { to: getAiChatPagePath(destination), options };
    const isCalledFromAiChatPanePage = isDefined(
      getAiChatPagePanePosition({ pane, newAiChatThreadId }),
    );

    if (isCalledFromAiChatPanePage) {
      pane.openInSamePane(aiChatPage);

      return;
    }

    pane.openOutsideSplitView(aiChatPage);
  };

  return { navigateToAiChatPage };
};
