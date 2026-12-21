import { useLingui } from '@lingui/react/macro';
import { getLoudestInboxAttentionLevel } from 'twenty-shared/ai';
import { type ReactNode } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { useAiChatPageThreadId } from '@/ai-chat/hooks/useAiChatPageThreadId';
import { useAiChatThreadClick } from '@/ai-chat/threads/hooks/useAiChatThreadClick';
import { InboxNewDirectMessageButton } from '@/inbox/components/InboxNewDirectMessageButton';
import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { NavigationDrawerInboxSectionAttentionDot } from '@/inbox/components/NavigationDrawerInboxSectionAttentionDot';
import { useInboxDirectMessages } from '@/inbox/hooks/useInboxDirectMessages';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { NavigationDrawerInboxSuggestedDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxSuggestedDirectMessageItem';
import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';
import { INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxDirectMessagesNavigationSectionId';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { getVisibleInboxDirectMessageSuggestedMembers } from '@/inbox/utils/getVisibleInboxDirectMessageSuggestedMembers';
import { NavigationMenuSectionSeeMore } from '@/navigation-menu-item/display/sections/components/NavigationMenuSectionSeeMore';
import { StyledNavigationMenuSectionHiddenItems } from '@/navigation-menu-item/display/sections/components/StyledNavigationMenuSectionHiddenItems';
import { getNavigationSectionVisibleItems } from '@/navigation-menu-item/display/utils/getNavigationSectionVisibleItems';
import { useSidePanelAiChatThreadId } from '@/side-panel/hooks/useSidePanelAiChatThreadId';
import { FetchMoreTrigger } from '@/ui/utilities/scroll/components/FetchMoreTrigger';
import { CollapsibleNavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/CollapsibleNavigationDrawerSection';

type NavigationMenuAiChatDirectMessagesSectionProps = {
  visibleItemLimit?: number | null;
  headerAction?: ReactNode;
};

export const NavigationMenuAiChatDirectMessagesSection = ({
  visibleItemLimit,
  headerAction,
}: NavigationMenuAiChatDirectMessagesSectionProps) => {
  const { t } = useLingui();
  const {
    directMessages: directMessageAttentions,
    getDirectMessageAttentionLevel,
  } = useInboxAttention();
  const sidePanelThreadId = useSidePanelAiChatThreadId();
  const pageThreadId = useAiChatPageThreadId();
  const currentThreadId = sidePanelThreadId ?? pageThreadId;
  const { handleThreadClick } = useAiChatThreadClick({
    resetNavigationStack: true,
  });
  const {
    directMessages,
    suggestedMembers,
    hasNextPage,
    endCursor,
    fetchMoreThreads,
  } = useInboxDirectMessages();
  const { switchToNewAiChat } = useSwitchToNewAiChat();
  const {
    visibleItems: visibleDirectMessages,
    hiddenItems: hiddenDirectMessages,
    hasHiddenItems,
  } = getNavigationSectionVisibleItems({
    items: directMessages,
    visibleItemLimit,
    hasMoreItemsToLoad: hasNextPage,
  });

  const visibleSuggestedMembers = getVisibleInboxDirectMessageSuggestedMembers({
    suggestedMembers,
    directMessageCount: directMessages.length,
    visibleItemLimit,
  });

  const fetchMoreTrigger = (
    <FetchMoreTrigger
      key={endCursor}
      hasNextPage={hasNextPage}
      onFetchMore={fetchMoreThreads}
    />
  );

  if (
    !isNonEmptyArray(directMessages) &&
    !isNonEmptyArray(suggestedMembers) &&
    !isDefined(headerAction)
  ) {
    return fetchMoreTrigger;
  }

  const renderDirectMessage = (
    directMessage: InboxDirectMessageSidebarItem,
  ) => (
    <NavigationDrawerInboxDirectMessageItem
      key={directMessage.threadId}
      directMessage={directMessage}
      attentionLevel={getDirectMessageAttentionLevel(directMessage.threadId)}
      isActive={directMessage.threadId === currentThreadId}
      onSelect={(threadId) => handleThreadClick({ id: threadId })}
    />
  );

  return (
    <CollapsibleNavigationDrawerSection
      sectionId={INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID}
      label={t`Direct messages`}
      collapsedLabelAccessory={
        <NavigationDrawerInboxSectionAttentionDot
          attentionLevel={getLoudestInboxAttentionLevel(
            directMessageAttentions.map(({ level }) => level),
          )}
        />
      }
      rightIcon={
        headerAction ?? (
          <InboxNewDirectMessageButton shouldOpenInFullPage={false} />
        )
      }
      alwaysShowRightIcon={isDefined(headerAction)}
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
