import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { InboxNewDirectMessageButton } from '@/inbox/components/InboxNewDirectMessageButton';
import { InboxThreadListFetchMoreTrigger } from '@/inbox/components/InboxThreadListFetchMoreTrigger';
import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { NavigationDrawerInboxSuggestedDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxSuggestedDirectMessageItem';
import { inboxDirectMessageSuggestedMembersSelector } from '@/inbox/states/selectors/inboxDirectMessageSuggestedMembersSelector';
import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesCollapsedMaxCount';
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
  const inboxDirectMessageSuggestedMembers = useAtomStateValue(
    inboxDirectMessageSuggestedMembersSelector,
  );
  const { switchToNewAiChat } = useSwitchToNewAiChat();
  const {
    visibleItems: visibleDirectMessages,
    hiddenItems: hiddenDirectMessages,
    hasHiddenItems,
  } = getNavigationSectionVisibleItems({
    items: inboxDirectMessageSidebarItems,
    visibleItemLimit,
    hasMoreItemsToLoad: inboxThreadList?.hasNextPage ?? false,
  });

  const visibleSuggestedMembers =
    hiddenDirectMessages.length > 0
      ? []
      : inboxDirectMessageSuggestedMembers.slice(
          0,
          Math.max(
            0,
            (visibleItemLimit ?? INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT) -
              visibleDirectMessages.length,
          ),
        );

  if (
    inboxDirectMessageSidebarItems.length === 0 &&
    inboxDirectMessageSuggestedMembers.length === 0 &&
    !isDefined(headerAction)
  ) {
    return null;
  }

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
          <InboxNewDirectMessageButton shouldOpenInFullPage={false} />
        )
      }
      alwaysShowRightIcon
    >
      {visibleDirectMessages.map(renderDirectMessage)}
      {visibleSuggestedMembers.map((member) => (
        <NavigationDrawerInboxSuggestedDirectMessageItem
          key={member.workspaceMemberId}
          member={member}
          onSelect={(workspaceMemberId) =>
            switchToNewAiChat({
              directMessageWorkspaceMemberIds: [workspaceMemberId],
            })
          }
        />
      ))}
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
