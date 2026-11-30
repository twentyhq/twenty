import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { InboxOpenDirectMessageButton } from '@/inbox/components/InboxOpenDirectMessageButton';
import { InboxThreadListFetchMoreTrigger } from '@/inbox/components/InboxThreadListFetchMoreTrigger';
import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxDirectMessagesNavigationSectionId';
import { INBOX_RECENT_THREAD_LIST_SOURCE } from '@/inbox/constants/InboxRecentThreadListSource';
import { useInboxThreadList } from '@/inbox/hooks/useInboxThreadList';
import { inboxDirectMessageSidebarItemsSelector } from '@/inbox/states/selectors/inboxDirectMessageSidebarItemsSelector';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { NavigationMenuSectionSeeMore } from '@/navigation-menu-item/display/sections/components/NavigationMenuSectionSeeMore';
import { StyledNavigationMenuSectionHiddenItems } from '@/navigation-menu-item/display/sections/components/StyledNavigationMenuSectionHiddenItems';
import { getNavigationSectionVisibleItems } from '@/navigation-menu-item/display/utils/getNavigationSectionVisibleItems';
import { useSidePanelAiChatThreadId } from '@/side-panel/hooks/useSidePanelAiChatThreadId';
import { CollapsibleNavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/CollapsibleNavigationDrawerSection';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type NavigationMenuAiChatDirectMessagesSectionProps = {
  visibleItemLimit?: number | null;
  headerAction?: ReactNode;
};

export const NavigationMenuAiChatDirectMessagesSection = ({
  visibleItemLimit,
  headerAction,
}: NavigationMenuAiChatDirectMessagesSectionProps) => {
  const { t } = useLingui();
  const sidePanelThreadId = useSidePanelAiChatThreadId();
  const pageThreadId = useAiChatPageThreadId();
  const currentThreadId = sidePanelThreadId ?? pageThreadId;
  const { handleThreadClick } = useAiChatThreadClick({
    resetNavigationStack: true,
  });
  const { inboxThreadList } = useInboxThreadList(
    INBOX_RECENT_THREAD_LIST_SOURCE,
  );
  const inboxDirectMessageSidebarItems = useAtomStateValue(
    inboxDirectMessageSidebarItemsSelector,
  );
  const {
    visibleItems: visibleDirectMessages,
    hiddenItems: hiddenDirectMessages,
    hasHiddenItems,
  } = getNavigationSectionVisibleItems({
    items: inboxDirectMessageSidebarItems,
    visibleItemLimit,
    hasMoreItemsToLoad: inboxThreadList?.hasNextPage ?? false,
  });

  const renderDirectMessage = (
    directMessage: InboxDirectMessageSidebarItem,
  ) => (
    <NavigationDrawerInboxDirectMessageItem
      key={directMessage.threadId}
      directMessage={directMessage}
      isActive={directMessage.threadId === currentThreadId}
      onSelect={(threadId) => handleThreadClick({ id: threadId })}
    />
  );

  const fetchMoreTrigger = (
    <InboxThreadListFetchMoreTrigger
      key={inboxThreadList?.endCursor ?? ''}
      source={INBOX_RECENT_THREAD_LIST_SOURCE}
    />
  );

  return (
    <CollapsibleNavigationDrawerSection
      sectionId={INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID}
      label={t`Direct messages`}
      rightIcon={
        headerAction ?? (
          <InboxOpenDirectMessageButton shouldOpenInFullPage={false} />
        )
      }
      alwaysShowRightIcon
    >
      {visibleDirectMessages.map(renderDirectMessage)}
      {hasHiddenItems && (
        <NavigationMenuSectionSeeMore
          sectionId={INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID}
          hiddenItems={
            <StyledNavigationMenuSectionHiddenItems>
              {hiddenDirectMessages.map(renderDirectMessage)}
              {fetchMoreTrigger}
            </StyledNavigationMenuSectionHiddenItems>
          }
        />
      )}
      {!hasHiddenItems && fetchMoreTrigger}
    </CollapsibleNavigationDrawerSection>
  );
};
