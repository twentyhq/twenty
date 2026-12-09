import { InboxDirectMessageAvatar } from '@/inbox/components/InboxDirectMessageAvatar';
import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useLingui } from '@lingui/react/macro';
import { INBOX_ATTENTION_LEVEL } from 'twenty-shared/ai';

type NavigationDrawerInboxDirectMessageItemProps = {
  directMessage: InboxDirectMessageSidebarItem;
  attention: InboxAttentionCount;
  isActive: boolean;
  onSelect: (threadId: string) => void;
};

export const NavigationDrawerInboxDirectMessageItem = ({
  directMessage,
  attention,
  isActive,
  onSelect,
}: NavigationDrawerInboxDirectMessageItemProps) => {
  const { t } = useLingui();
  const isNavigationDrawerContentExpanded =
    useIsNavigationDrawerContentExpanded();
  const peerName = directMessage.peer?.name ?? t`Former member`;
  const attentionLevel = attention.level;
  const hasAttention = attentionLevel !== INBOX_ATTENTION_LEVEL.NONE;
  const hasCount = hasAttention && attention.count > 0;
  const isDotShown =
    hasAttention && !(hasCount && isNavigationDrawerContentExpanded);
  const attentionLabel = hasAttention
    ? t(INBOX_ATTENTION_LEVEL_LABELS[attentionLevel])
    : undefined;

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
      iconAccessory={
        isDotShown ? (
          <StyledNavigationDrawerAttentionDot
            data-attention-level={attentionLevel}
            aria-hidden="true"
          />
        ) : undefined
      }
      accessibleSecondaryLabel={
        hasCount ? `${attentionLabel} · ${attention.count}` : attentionLabel
      }
      active={isActive}
      isUnread={directMessage.isUnread}
      onClick={() => onSelect(directMessage.threadId)}
      triggerEvent="CLICK"
      preventCollapseOnMobile
      rightOptions={
        hasCount ? (
          <NavigationDrawerInboxCountBadge
            count={attention.count}
            attentionLevel={attentionLevel}
          />
        ) : undefined
      }
      alwaysShowRightOptions={hasCount}
    />
  );
};
