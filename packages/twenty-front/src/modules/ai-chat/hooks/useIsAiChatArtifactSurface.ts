import { isDefined } from 'twenty-shared/utils';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { isWorkspaceSetupChatActiveState } from '@/ai-chat/states/isWorkspaceSetupChatActiveState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useIsAiChatArtifactSurface = () => {
  const aiChatPageThreadId = useAiChatPageThreadId();
  const isWorkspaceSetupChatActive = useAtomStateValue(
    isWorkspaceSetupChatActiveState,
  );

  return isDefined(aiChatPageThreadId) && !isWorkspaceSetupChatActive;
};
