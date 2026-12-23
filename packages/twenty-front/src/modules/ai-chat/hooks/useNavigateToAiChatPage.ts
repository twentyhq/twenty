import { isDefined, isValidUuid } from 'twenty-shared/utils';
import { useStore } from 'jotai';

import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { useNavigateToAiChatRoute } from '@/ai-chat/hooks/useNavigateToAiChatRoute';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { checkIfFeatureFlagIsEnabledOnWorkspace } from '@/workspace/utils/checkIfFeatureFlagIsEnabledOnWorkspace';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { isCurrentPathAiChatPage } from '~/utils/isCurrentPathAiChatPage';

export const useNavigateToAiChatPage = () => {
  const store = useStore();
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

    const isNewChat = threadId === store.get(newAiChatThreadIdState.atom);

    navigateToAiChatRoute({
      isInbox: checkIfFeatureFlagIsEnabledOnWorkspace(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        store.get(currentWorkspaceState.atom),
      ),
      threadId:
        isDefined(threadId) && isValidUuid(threadId) && !isNewChat
          ? threadId
          : null,
      options: {
        state: {
          returnLocation: `${window.location.pathname}${window.location.search}${window.location.hash}`,
        },
      },
    });
  };

  return { navigateToAiChatPage };
};
