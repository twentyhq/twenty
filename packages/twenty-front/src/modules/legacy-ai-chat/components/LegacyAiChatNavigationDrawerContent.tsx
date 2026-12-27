import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';

import { AiChatSkeletonLoader } from '@/ai-chat/components/AiChatSkeletonLoader';
import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { NavigationDrawerInboxThreadSection } from '@/inbox/components/NavigationDrawerInboxThreadSection';
import { useRecentInboxThreads } from '@/inbox/hooks/useRecentInboxThreads';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { FetchMoreTrigger } from '@/ui/utilities/scroll/components/FetchMoreTrigger';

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
  const { threads, isLoading, endCursor, hasNextPage, fetchMoreThreads } =
    useRecentInboxThreads();

  if (isLoading) {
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
        <FetchMoreTrigger
          key={endCursor}
          hasNextPage={hasNextPage}
          onFetchMore={fetchMoreThreads}
        />
      </StyledThreadList>
    </StyledContainer>
  );
};
