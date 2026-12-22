import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { InboxThreadConversationType } from 'twenty-shared/ai';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

import { AiChatSkeletonLoader } from '@/ai-chat/components/AiChatSkeletonLoader';
import { NavigationDrawerInboxChannelsSection } from '@/inbox/components/NavigationDrawerInboxChannelsSection';
import { NavigationDrawerInboxThreadSection } from '@/inbox/components/NavigationDrawerInboxThreadSection';
import { NavigationDrawerPersonalInboxLink } from '@/inbox/components/NavigationDrawerPersonalInboxLink';
import { NavigationDrawerInboxDirectMessagesSection } from '@/inbox/components/NavigationDrawerInboxDirectMessagesSection';
import { InboxNewDirectMessageButton } from '@/inbox/components/InboxNewDirectMessageButton';
import { INBOX_RECENT_THREADS_MAX_COUNT } from '@/inbox/constants/InboxRecentThreadsMaxCount';
import { useInboxThreadClick } from '@/inbox/hooks/useInboxThreadClick';
import { useSidePanelAiChatThreadId } from '@/side-panel/hooks/useSidePanelAiChatThreadId';
import { INBOX_RECENTS_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxRecentsNavigationSectionId';
import { useInboxDirectMessages } from '@/inbox/hooks/useInboxDirectMessages';
import { useRecentInboxThreads } from '@/inbox/hooks/useRecentInboxThreads';
import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';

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

const StyledSectionsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[3]};
`;

export const NavigationDrawerInboxContent = () => {
  const { t } = useLingui();
  const isExpanded = useIsNavigationDrawerContentExpanded();

  const aiChatPageThreadId = useAiChatPageThreadId();
  const sidePanelThreadId = useSidePanelAiChatThreadId();
  const { handleThreadClick, handleDirectMessageClick } = useInboxThreadClick({
    shouldOpenInFullPage: true,
  });

  const { threads, isLoading } = useRecentInboxThreads(
    InboxThreadConversationType.STANDARD,
  );
  const { directMessages, suggestedMembers } = useInboxDirectMessages();
  const { switchToNewAiChat } = useSwitchToNewAiChat({
    shouldOpenInFullPage: true,
  });

  if (isLoading) {
    return (
      <StyledContainer>
        {isExpanded && <AiChatSkeletonLoader />}
      </StyledContainer>
    );
  }

  const recentThreads = threads.slice(0, INBOX_RECENT_THREADS_MAX_COUNT);

  return (
    <StyledContainer>
      <StyledThreadList>
        <StyledSectionsContainer>
          <NavigationDrawerPersonalInboxLink />
          <NavigationDrawerInboxChannelsSection />
          {(isNonEmptyArray(directMessages) ||
            isNonEmptyArray(suggestedMembers)) && (
            <NavigationDrawerInboxDirectMessagesSection
              directMessages={directMessages}
              suggestedMembers={suggestedMembers}
              currentThreadId={sidePanelThreadId ?? aiChatPageThreadId}
              onSelect={handleDirectMessageClick}
              onSelectSuggestedMember={(workspaceMemberId) =>
                switchToNewAiChat({
                  directMessageWorkspaceMemberIds: [workspaceMemberId],
                })
              }
              headerAction={
                <InboxNewDirectMessageButton shouldOpenInFullPage />
              }
            />
          )}
          {recentThreads.length > 0 && (
            <NavigationDrawerInboxThreadSection
              sectionId={INBOX_RECENTS_NAVIGATION_SECTION_ID}
              title={t`Recent`}
              threads={recentThreads}
              currentThreadId={aiChatPageThreadId}
              onThreadClick={handleThreadClick}
            />
          )}
        </StyledSectionsContainer>
      </StyledThreadList>
    </StyledContainer>
  );
};
