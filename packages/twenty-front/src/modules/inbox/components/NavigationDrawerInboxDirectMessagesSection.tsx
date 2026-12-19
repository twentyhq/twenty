import { NavigationDrawerInboxDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxDirectMessageItem';
import { NavigationDrawerInboxSectionAttentionDot } from '@/inbox/components/NavigationDrawerInboxSectionAttentionDot';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { NavigationDrawerInboxSuggestedDirectMessageItem } from '@/inbox/components/NavigationDrawerInboxSuggestedDirectMessageItem';
import { INBOX_DIRECT_MESSAGES_COLLAPSED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesCollapsedMaxCount';
import { INBOX_DIRECT_MESSAGES_EXPANDED_MAX_COUNT } from '@/inbox/constants/InboxDirectMessagesExpandedMaxCount';
import { INBOX_DIRECT_MESSAGES_NAVIGATION_SECTION_ID } from '@/inbox/constants/InboxDirectMessagesNavigationSectionId';
import { type InboxDirectMessageMember } from '@/inbox/types/InboxDirectMessageMember';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { getVisibleInboxDirectMessageSidebarItems } from '@/inbox/utils/getVisibleInboxDirectMessageSidebarItems';
import { getVisibleInboxDirectMessageSuggestedMembers } from '@/inbox/utils/getVisibleInboxDirectMessageSuggestedMembers';
import { CollapsibleNavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/CollapsibleNavigationDrawerSection';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useLingui } from '@lingui/react/macro';
import { getLoudestInboxAttentionLevel } from 'twenty-shared/ai';
import { type ReactNode, useState } from 'react';
import { IconChevronExpand } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

type NavigationDrawerInboxDirectMessagesSectionProps = {
  directMessages: readonly InboxDirectMessageSidebarItem[];
  suggestedMembers: readonly InboxDirectMessageMember[];
  currentThreadId: string | null;
  onSelect: (threadId: string) => void;
  onSelectSuggestedMember: (workspaceMemberId: string) => void;
  headerAction: ReactNode;
};

export const NavigationDrawerInboxDirectMessagesSection = ({
  directMessages,
  suggestedMembers,
  currentThreadId,
  onSelect,
  onSelectSuggestedMember,
  headerAction,
}: NavigationDrawerInboxDirectMessagesSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const {
    directMessages: directMessageAttentions,
    getDirectMessageAttentionLevel,
  } = useInboxAttention();
  const isNavigationDrawerContentExpanded =
    useIsNavigationDrawerContentExpanded();
  const [isShowingMore, setIsShowingMore] = useState(false);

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
  const visibleSuggestedMembers = getVisibleInboxDirectMessageSuggestedMembers({
    suggestedMembers,
    directMessageCount: directMessages.length,
  });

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
      rightIcon={headerAction}
    >
      {visibleDirectMessages.map((directMessage) => (
        <NavigationDrawerInboxDirectMessageItem
          key={directMessage.threadId}
          directMessage={directMessage}
          attentionLevel={getDirectMessageAttentionLevel(
            directMessage.threadId,
          )}
          isActive={directMessage.threadId === currentThreadId}
          onSelect={onSelect}
        />
      ))}
      {visibleSuggestedMembers.map((member) => (
        <NavigationDrawerInboxSuggestedDirectMessageItem
          key={member.workspaceMemberId}
          member={member}
          onSelect={onSelectSuggestedMember}
        />
      ))}
      {hasMoreDirectMessages && isNavigationDrawerContentExpanded && (
        <NavigationDrawerItem
          label={isShowingMore ? t`Show less` : t`Show more`}
          Icon={
            <IconChevronExpand
              isExpanded={isShowingMore}
              size={theme.icon.size.md}
              stroke={theme.icon.stroke.md}
            />
          }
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
