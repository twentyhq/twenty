import { useLingui } from '@lingui/react/macro';
import {
  INBOX_ATTENTION_LEVEL,
  type InboxAttentionLevel,
} from 'twenty-shared/ai';

import { aiChatThreadViewVisitFamilyState } from '@/ai-chat/states/view/aiChatThreadViewVisitFamilyState';
import { InboxDirectMessageAvatar } from '@/inbox/components/InboxDirectMessageAvatar';
import { NavigationDrawerInboxAttentionBadge } from '@/inbox/components/NavigationDrawerInboxAttentionBadge';
import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';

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
  const aiChatThreadViewVisit = useAtomFamilyStateValue(
    aiChatThreadViewVisitFamilyState,
    { threadId: directMessage.threadId },
  );
  const peerName = directMessage.peer?.name ?? t`Former member`;
  const hasAttention = attentionLevel !== INBOX_ATTENTION_LEVEL.NONE;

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
        hasAttention && !isNavigationDrawerContentExpanded ? (
          <StyledNavigationDrawerAttentionDot
            data-attention-level={attentionLevel}
            aria-hidden="true"
          />
        ) : undefined
      }
      rightOptions={
        hasAttention && isNavigationDrawerContentExpanded ? (
          <NavigationDrawerInboxAttentionBadge
            attentionLevel={attentionLevel}
          />
        ) : undefined
      }
      alwaysShowRightOptions={hasAttention}
      accessibleSecondaryLabel={
        hasAttention
          ? t(INBOX_ATTENTION_LEVEL_LABELS[attentionLevel])
          : undefined
      }
      active={isActive}
      isUnread={aiChatThreadViewVisit?.isKeptUnread ?? directMessage.isUnread}
      onClick={() => onSelect(directMessage.threadId)}
      triggerEvent="CLICK"
      preventCollapseOnMobile
    />
  );
};
