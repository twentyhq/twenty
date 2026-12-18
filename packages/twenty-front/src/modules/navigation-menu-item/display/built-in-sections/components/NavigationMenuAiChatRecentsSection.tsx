import { useLingui } from '@lingui/react/macro';
import {
  getLoudestInboxAttentionLevel,
  InboxThreadConversationType,
} from 'twenty-shared/ai';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AiChatSkeletonLoader } from '@/ai-chat/components/AiChatSkeletonLoader';
import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { NavigationDrawerInboxSectionAttentionDot } from '@/inbox/components/NavigationDrawerInboxSectionAttentionDot';
import { NavigationDrawerInboxThreadItem } from '@/inbox/components/NavigationDrawerInboxThreadItem';
import { NavigationDrawerInboxThreadSection } from '@/inbox/components/NavigationDrawerInboxThreadSection';
import { INBOX_RECENTS_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxRecentsNavigationSectionId';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useRecentInboxThreads } from '@/inbox/hooks/useRecentInboxThreads';
import { useHasNavigationMenuDirectMessagesSection } from '@/navigation-menu-item/display/hooks/useHasNavigationMenuDirectMessagesSection';
import { NavigationMenuSectionSeeMore } from '@/navigation-menu-item/display/sections/components/NavigationMenuSectionSeeMore';
import { StyledNavigationMenuSectionHiddenItems } from '@/navigation-menu-item/display/sections/components/StyledNavigationMenuSectionHiddenItems';
import { getNavigationSectionVisibleItems } from '@/navigation-menu-item/display/utils/getNavigationSectionVisibleItems';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { FetchMoreTrigger } from '@/ui/utilities/scroll/components/FetchMoreTrigger';

type NavigationMenuAiChatRecentsSectionProps = {
  visibleItemLimit?: number | null;
  headerAction?: ReactNode;
};

export const NavigationMenuAiChatRecentsSection = ({
  visibleItemLimit,
  headerAction,
}: NavigationMenuAiChatRecentsSectionProps) => {
  const { t } = useLingui();
  const currentThreadId = useAiChatPageThreadId();
  const { handleThreadClick } = useAiChatThreadClick({
    shouldOpenInFullPage: true,
  });
  const isExpanded = useIsNavigationDrawerContentExpanded();
  const hasDirectMessagesSection = useHasNavigationMenuDirectMessagesSection();
  const { getThreadAttentionLevel } = useInboxAttention();
  const {
    threads: recentThreads,
    isLoading,
    hasNextPage,
    endCursor,
    fetchMoreThreads,
  } = useRecentInboxThreads(
    hasDirectMessagesSection ? InboxThreadConversationType.STANDARD : undefined,
  );

  if (isLoading && !isDefined(headerAction)) {
    return isExpanded ? <AiChatSkeletonLoader /> : null;
  }

  const isEmpty = recentThreads.length === 0 && !isDefined(headerAction);
  const fetchMoreTrigger = (
    <FetchMoreTrigger
      key={endCursor}
      hasNextPage={hasNextPage}
      onFetchMore={fetchMoreThreads}
    />
  );

  if (isEmpty) {
    return fetchMoreTrigger;
  }

  const {
    visibleItems: visibleThreads,
    hiddenItems: hiddenThreads,
    hasHiddenItems: hasHiddenThreads,
  } = getNavigationSectionVisibleItems({
    items: recentThreads,
    visibleItemLimit,
    hasMoreItemsToLoad: hasNextPage,
  });

  return (
    <NavigationDrawerInboxThreadSection
      sectionId={INBOX_RECENTS_NAVIGATION_SECTION_ID}
      title={t`Recent chats`}
      threads={visibleThreads}
      currentThreadId={currentThreadId}
      onThreadClick={handleThreadClick}
      collapsedLabelAccessory={
        <NavigationDrawerInboxSectionAttentionDot
          attentionLevel={getLoudestInboxAttentionLevel(
            recentThreads.map(({ id }) => getThreadAttentionLevel(id)),
          )}
        />
      }
      headerAction={headerAction}
      footer={
        <>
          {hasHiddenThreads && (
            <NavigationMenuSectionSeeMore
              sectionId="AiChatRecents"
              hiddenItems={
                <StyledNavigationMenuSectionHiddenItems>
                  {hiddenThreads.map((thread) => (
                    <NavigationDrawerInboxThreadItem
                      key={thread.id}
                      thread={thread}
                      attentionLevel={getThreadAttentionLevel(thread.id)}
                      isActive={currentThreadId === thread.id}
                      onClick={handleThreadClick}
                    />
                  ))}
                  {fetchMoreTrigger}
                </StyledNavigationMenuSectionHiddenItems>
              }
            />
          )}
          {!hasHiddenThreads && fetchMoreTrigger}
        </>
      }
    />
  );
};
