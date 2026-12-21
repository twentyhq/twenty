import { useStore } from 'jotai';

import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type AiChatThreadRecord } from '@/ai-chat/threads/types/AiChatThreadRecord';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';
import { shouldOpenThreadInInboxSplitView } from '@/inbox/utils/shouldOpenThreadInInboxSplitView';
import { checkIfFeatureFlagIsEnabledOnWorkspace } from '@/workspace/utils/checkIfFeatureFlagIsEnabledOnWorkspace';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useInboxThreadChange = ({
  onChatThreadChange,
  shouldReplace = false,
}: {
  onChatThreadChange: (threadId: string) => void;
  shouldReplace?: boolean;
}) => {
  const store = useStore();
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();

  const openThread = ({
    id,
    conversationType,
  }: Pick<AiChatThreadRecord, 'id' | 'conversationType'>) => {
    const isInboxEnabled = checkIfFeatureFlagIsEnabledOnWorkspace(
      FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
      store.get(currentWorkspaceState.atom),
    );

    if (
      shouldOpenThreadInInboxSplitView({ isInboxEnabled, conversationType })
    ) {
      void navigateToDefaultInboxView({ threadId: id, shouldReplace });
      return;
    }

    onChatThreadChange(id);
  };

  const handleThreadChange = (threadId: string) => {
    const thread = store.get(
      aiChatThreadRecordFamilySelector.selectorFamily(threadId),
    );

    openThread(thread ?? { id: threadId });
  };

  return { handleThreadChange, openThread };
};
