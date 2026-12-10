import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';
import { themeCssVariables } from 'twenty-ui/theme';

import { InboxDirectMessageAvatar } from '@/inbox/components/InboxDirectMessageAvatar';
import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';

// Sized like a one-digit count badge, so the dot sits where counts show
const StyledAttentionDotSlot = styled.span`
  align-items: center;
  display: flex;
  height: ${themeCssVariables.spacing[4]};
  justify-content: center;
  margin-right: calc(${themeCssVariables.spacing[1]} - 1px);
  min-width: ${themeCssVariables.spacing[6]};
`;

type NavigationDrawerInboxDirectMessageItemProps = {
  directMessage: InboxDirectMessageSidebarItem;
  attentionLevel: InboxAttentionLevel;
  isActive: boolean;
  onSelect: (threadId: string) => void;
};

export const NavigationDrawerInboxDirectMessageItem = ({
  directMessage,
  attentionLevel,
  isActive,
  onSelect,
}: NavigationDrawerInboxDirectMessageItemProps) => {
  const { t } = useLingui();
  const isNavigationDrawerContentExpanded =
    useIsNavigationDrawerContentExpanded();
  const peerName = directMessage.peer?.name ?? t`Former member`;
  const hasAttention = attentionLevel !== INBOX_ATTENTION_LEVEL.NONE;
  const attentionDot = hasAttention ? (
    <StyledNavigationDrawerAttentionDot
      data-attention-level={attentionLevel}
      data-placement={isNavigationDrawerContentExpanded ? 'inline' : undefined}
      aria-hidden="true"
    />
  ) : undefined;

  return (
    <NavigationDrawerItem
      label={peerName}
      Icon={
        <InboxDirectMessageAvatar
          workspaceMemberId={directMessage.peer?.workspaceMemberId}
          name={peerName}
          avatarUrl={directMessage.peer?.avatarUrl}
          colorSeed={
            directMessage.peer?.workspaceMemberId ?? directMessage.threadId
          }
        />
      }
      // A collapsed drawer hides right options, so the dot moves onto the avatar
      iconAccessory={
        isNavigationDrawerContentExpanded ? undefined : attentionDot
      }
      rightOptions={
        hasAttention && isNavigationDrawerContentExpanded ? (
          <StyledAttentionDotSlot>{attentionDot}</StyledAttentionDotSlot>
        ) : undefined
      }
      alwaysShowRightOptions={hasAttention}
      accessibleSecondaryLabel={
        hasAttention
          ? t(INBOX_ATTENTION_LEVEL_LABELS[attentionLevel])
          : undefined
      }
      active={isActive}
      isUnread={directMessage.isUnread}
      onClick={() => onSelect(directMessage.threadId)}
      triggerEvent="CLICK"
      preventCollapseOnMobile
    />
  );
};
