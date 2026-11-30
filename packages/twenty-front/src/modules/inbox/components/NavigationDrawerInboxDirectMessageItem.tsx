import { AiChatMemberPresence } from '@/ai-chat/threads/components/AiChatMemberPresence';
import { InboxThreadActionsDropdown } from '@/inbox/components/InboxThreadActionsDropdown';
import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { aiChatThreadRecordFamilySelector } from '@/ai-chat/threads/states/selectors/aiChatThreadRecordFamilySelector';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { getCommandMenuDropdownIdFromCommandMenuId } from '@/command-menu-item/utils/getCommandMenuDropdownIdFromCommandMenuId';
import { isDropdownOpenComponentState } from '@/ui/layout/dropdown/states/isDropdownOpenComponentState';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useId } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { useIsMobile } from 'twenty-ui/utilities';

const StyledUnreadMessageCount = styled.span`
  display: flex;

  .navigation-drawer-item:hover &,
  .navigation-drawer-item:has(:focus-visible) &,
  &[data-hidden='true'] {
    display: none;
  }
`;

const StyledActions = styled.span`
  display: none;

  .navigation-drawer-item:hover &,
  .navigation-drawer-item:has(:focus-visible) &,
  &[data-visible='true'] {
    display: flex;
  }
`;

type NavigationDrawerInboxDirectMessageItemProps = {
  directMessage: InboxDirectMessageSidebarItem;
  isActive: boolean;
  onSelect: (threadId: string) => void;
};

export const NavigationDrawerInboxDirectMessageItem = ({
  directMessage,
  isActive,
  onSelect,
}: NavigationDrawerInboxDirectMessageItemProps) => {
  const { t } = useLingui();
  const peerName = directMessage.peer?.name ?? t`Former member`;
  const thread = useAtomFamilySelectorValue(
    aiChatThreadRecordFamilySelector,
    directMessage.threadId,
  );
  const isMobile = useIsMobile();
  const actionsInstanceId = useId();
  const isDropdownOpen = useAtomComponentStateValue(
    isDropdownOpenComponentState,
    getCommandMenuDropdownIdFromCommandMenuId(actionsInstanceId),
  );
  const { unreadMessageCount } = directMessage;
  const hasUnreadMessageCount = unreadMessageCount > 0;
  const actions = isDefined(thread) ? (
    <InboxThreadActionsDropdown
      thread={thread}
      instanceId={actionsInstanceId}
    />
  ) : undefined;
  const getRightOptions = () => {
    if (!hasUnreadMessageCount) {
      return actions;
    }

    return (
      <>
        <StyledUnreadMessageCount data-hidden={isDropdownOpen}>
          <NavigationDrawerInboxCountBadge
            count={unreadMessageCount}
            isNeedingYou
          />
        </StyledUnreadMessageCount>
        {isDefined(actions) && (
          <StyledActions data-visible={isDropdownOpen || isMobile}>
            {actions}
          </StyledActions>
        )}
      </>
    );
  };

  return (
    <NavigationDrawerItem
      label={peerName}
      Icon={
        <AiChatMemberPresence
          workspaceMemberId={directMessage.peer?.workspaceMemberId}
        >
          <Avatar
            name={peerName}
            src={directMessage.peer?.avatarUrl}
            colorSeed={
              directMessage.peer?.workspaceMemberId ?? directMessage.threadId
            }
            shape="circle"
            size="md"
          />
        </AiChatMemberPresence>
      }
      accessibleSecondaryLabel={
        hasUnreadMessageCount ? `${unreadMessageCount}` : undefined
      }
      active={isActive}
      isUnread={directMessage.isUnread}
      onClick={() => onSelect(directMessage.threadId)}
      triggerEvent="CLICK"
      preventCollapseOnMobile
      isRightOptionsDropdownOpen={isDropdownOpen}
      alwaysShowRightOptions={hasUnreadMessageCount}
      rightOptions={getRightOptions()}
    />
  );
};
