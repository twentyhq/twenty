import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';

import { AiChatSkeletonLoader } from '@/ai-chat/components/AiChatSkeletonLoader';
import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { InboxThreadListFetchMoreTrigger } from '@/inbox/components/InboxThreadListFetchMoreTrigger';
import { NavigationDrawerInboxThreadSection } from '@/inbox/components/NavigationDrawerInboxThreadSection';
import { INBOX_RECENT_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxRecentThreadListSource';
import { useInboxThreadList } from '@/inbox/hooks/useInboxThreadList';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';

const StyledContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
`;

const StyledThreadList = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  width: 100%;
`;

const LEGACY_AI_CHAT_RECENTS_NAVIGATION_SECTION_ID = 'AiChatRecents';

export const LegacyAiChatNavigationDrawerContent = () => {
  const { t } = useLingui();
  const isExpanded = useIsNavigationDrawerContentExpanded();
  const aiChatPageThreadId = useAiChatPageThreadId();
  const { handleThreadClick } = useAiChatThreadClick({
    resetNavigationStack: true,
  });
  const { threads, isLoading } = useInboxThreadList(
    INBOX_RECENT_THREAD_LIST_SOURCE,
  );

  if (isLoading && threads.length === 0) {
    return (
      <StyledContainer>
        {isExpanded && <AiChatSkeletonLoader />}
      </StyledContainer>
    );
  }

  return (
    <StyledContainer>
      <StyledThreadList>
        {threads.length > 0 && (
          <NavigationDrawerInboxThreadSection
            sectionId={LEGACY_AI_CHAT_RECENTS_NAVIGATION_SECTION_ID}
            title={t`Recent`}
            threads={threads}
            currentThreadId={aiChatPageThreadId}
            onThreadClick={handleThreadClick}
          />
        )}
        <InboxThreadListFetchMoreTrigger
          source={INBOX_RECENT_THREAD_LIST_SOURCE}
        />
      </StyledThreadList>
    </StyledContainer>
  );
};
