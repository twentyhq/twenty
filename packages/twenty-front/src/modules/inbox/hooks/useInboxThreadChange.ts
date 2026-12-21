import { useStore } from 'jotai';

import { aiChatThreadIsDirectMessageFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadIsDirectMessageFamilySelector';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';

export const useInboxThreadChange = ({
  onChatThreadChange,
  replace = false,
}: {
  onChatThreadChange: (threadId: string) => void;
  replace?: boolean;
}) => {
  const store = useStore();
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();

  const handleThreadChange = (threadId: string) => {
    const isDirectMessage = store.get(
      aiChatThreadIsDirectMessageFamilySelector.selectorFamily(threadId),
    );

    if (isDirectMessage) {
      void navigateToDefaultInboxView({ threadId, replace });
      return;
    }

    onChatThreadChange(threadId);
  };

  return { handleThreadChange };
};
