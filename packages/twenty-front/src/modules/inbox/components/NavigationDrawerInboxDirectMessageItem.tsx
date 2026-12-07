import { InboxDirectMessageAvatar } from '@/inbox/components/InboxDirectMessageAvatar';
import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { type InboxDirectMessageSidebarItem } from '@/inbox/types/InboxDirectMessageSidebarItem';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type InboxAttentionLevel } from 'twenty-shared/ai';

const StyledDirectMessageAttentionDot = styled(
  StyledNavigationDrawerAttentionDot,
)`
  z-index: 1;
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
  const peerName = directMessage.peer?.name ?? t`Former member`;

  return (
    <NavigationDrawerItem
      label={peerName}
      Icon={
        <>
          <InboxDirectMessageAvatar
            workspaceMemberId={directMessage.peer?.workspaceMemberId}
            name={peerName}
            avatarUrl={directMessage.peer?.avatarUrl}
            colorSeed={
              directMessage.peer?.workspaceMemberId ?? directMessage.threadId
            }
          />
          {attentionLevel !== 'NONE' && (
            <StyledDirectMessageAttentionDot
              data-attention-level={attentionLevel}
              aria-hidden="true"
            />
          )}
        </>
      }
      accessibleSecondaryLabel={
        attentionLevel === 'NONE'
          ? undefined
          : t(INBOX_ATTENTION_LEVEL_LABELS[attentionLevel])
      }
      active={isActive}
      isUnread={directMessage.isUnread}
      onClick={() => onSelect(directMessage.threadId)}
      triggerEvent="CLICK"
      preventCollapseOnMobile
    />
  );
};
