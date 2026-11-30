import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesCollapsedMaxCount';
import { INBOX_DIRECT_MESSAGES_EXPANDED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesExpandedMaxCount';
import { INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxDirectMessagesNavigationSectionId';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { getVisibleInboxDirectMessageSidebarItems } from '@/inbox/utils/getVisibleInboxDirectMessageSidebarItems';
import { NavigationMenuSectionSeeMore } from '@/navigation-menu-item/display/sections/components/NavigationMenuSectionSeeMore';
import { StyledNavigationMenuSectionHiddenItems } from '@/navigation-menu-item/display/sections/components/StyledNavigationMenuSectionHiddenItems';
import { getNavigationSectionVisibleItems } from '@/navigation-menu-item/display/utils/getNavigationSectionVisibleItems';
import { CollapsibleNavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/CollapsibleNavigationDrawerSection';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useLingui } from '@lingui/react/macro';
import { isUndefined } from '@sniptt/guards';
import { type ReactNode, useState } from 'react';
import { IconChevronDown, IconChevronUp } from 'twenty-ui/icon';

type NavigationDrawerInboxDirectMessagesSectionProps = {
  directMessages: readonly InboxDirectMessageSidebarItem[];
  currentThreadId: string | null;
  onSelect: (threadId: string) => void;
  memberPicker: ReactNode;
  visibleItemLimit?: number | null;
  hasMoreItemsToLoad?: boolean;
  fetchMoreTrigger?: ReactNode;
};

export const NavigationDrawerInboxDirectMessagesSection = ({
  directMessages,
  currentThreadId,
  onSelect,
  memberPicker,
  visibleItemLimit,
  hasMoreItemsToLoad = false,
  fetchMoreTrigger,
}: NavigationDrawerInboxDirectMessagesSectionProps) => {
  const { t } = useLingui();
  const isNavigationDrawerContentExpanded =
    useIsNavigationDrawerContentExpanded();
  const [isShowingMore, setIsShowingMore] = useState(false);
  const isInCustomizableSidebar = !isUndefined(visibleItemLimit);

  const renderDirectMessage = (
    directMessage: InboxDirectMessageSidebarItem,
  ) => (
    <NavigationDrawerInboxDirectMessageItem
      key={directMessage.threadId}
      directMessage={directMessage}
      isActive={directMessage.threadId === currentThreadId}
      onSelect={onSelect}
    />
  );

  if (isInCustomizableSidebar) {
    const {
      visibleItems: visibleDirectMessages,
      hiddenItems: hiddenDirectMessages,
      hasHiddenItems,
    } = getNavigationSectionVisibleItems({
      items: [...directMessages],
      visibleItemLimit,
      hasMoreItemsToLoad,
    });

    return (
      <CollapsibleNavigationDrawerSection
        sectionId={INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID}
        label={t`Direct messages`}
        rightIcon={memberPicker}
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
  }

  const collapsedDirectMessages = getVisibleInboxDirectMessageSidebarItems({
    directMessages,
    currentThreadId,
    maxCount: INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT,
  });
  const expandedDirectMessages = getVisibleInboxDirectMessageSidebarItems({
    directMessages,
    currentThreadId,
    maxCount: INBOX_DIRECT_MESSAGES_EXPANDED_MAX_COUNT,
  });
  const hasMoreDirectMessages =
    expandedDirectMessages.length > collapsedDirectMessages.length;
  const visibleDirectMessages = isShowingMore
    ? expandedDirectMessages
    : collapsedDirectMessages;

  return (
    <CollapsibleNavigationDrawerSection
      sectionId={INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID}
      label={t`Direct messages`}
      rightIcon={memberPicker}
      alwaysShowRightIcon
    >
      {visibleDirectMessages.map(renderDirectMessage)}
      {hasMoreDirectMessages && isNavigationDrawerContentExpanded && (
        <NavigationDrawerItem
          label={isShowingMore ? t`Show less` : t`Show more`}
          Icon={isShowingMore ? IconChevronUp : IconChevronDown}
          variant="tertiary"
          aria-expanded={isShowingMore}
          onClick={() => setIsShowingMore(!isShowingMore)}
          triggerEvent="CLICK"
          preventCollapseOnMobile
        />
      )}
    </CollapsibleNavigationDrawerSection>
  );
};
