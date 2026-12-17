import { useContext } from 'react';
import {
  assertIsDefinedOrThrow,
  isDefined,
  isValidUuid,
} from 'twenty-shared/utils';
import { useStore } from 'jotai';

import { newAiChatThreadIdState } from '@/ai-chat/states/newAiChatThreadIdState';
import { getAiChatPageRoute } from '@/ai-chat/utils/getAiChatPageRoute';

import { AppNavigatorContext } from '@/app/contexts/AppNavigatorContext';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { checkIfFeatureFlagIsEnabledOnWorkspace } from '@/workspace/utils/checkIfFeatureFlagIsEnabledOnWorkspace';
import { FeatureFlagKey } from '~/generated-metadata/graphql';
import { isCurrentPathAiChatPage } from '~/utils/isCurrentPathAiChatPage';

export const useNavigateToAiChatPage = () => {
  const store = useStore();
  const appNavigator = useContext(AppNavigatorContext);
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

    const aiChatPageRoute = getAiChatPageRoute({
      isInbox: checkIfFeatureFlagIsEnabledOnWorkspace(
        FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
        store.get(currentWorkspaceState.atom),
      ),
      threadId:
        isDefined(threadId) && isValidUuid(threadId) && !isNewChat
          ? threadId
          : null,
    });

    assertIsDefinedOrThrow(appNavigator);
    appNavigator.push(aiChatPageRoute, {
      returnLocation: `${window.location.pathname}${window.location.search}${window.location.hash}`,
    });
  };

  return { navigateToAiChatPage };
};
