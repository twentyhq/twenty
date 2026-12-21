import { useLingui } from '@lingui/react/macro';
import { type ReactElement, type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { INBOX_ATTENTION_LEVEL_LABELS } from '@/inbox/constants/InboxAttentionLevelLabels';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';
import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';
import { InboxAttentionLevel } from '~/generated-metadata/graphql';

type NavigationDrawerInboxChannelNavigationProps = {
  channel: AiChatChannel;
  attention?: InboxAttentionCount;
  isActive: boolean;
  icon?: ReactElement;
  rightOptions?: ReactNode;
  isRightOptionsDropdownOpen?: boolean;
};

export const NavigationDrawerInboxChannelNavigation = ({
  channel,
  attention,
  isActive,
  icon,
  rightOptions,
  isRightOptionsDropdownOpen,
}: NavigationDrawerInboxChannelNavigationProps) => {
  const { t } = useLingui();
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();
  const isNavigationDrawerContentExpanded =
    useIsNavigationDrawerContentExpanded();
  const isChannelAccessible = channel.isAccessible ?? false;
  const hasUnreadThreads = isDefined(attention) && attention.count > 0;
  const channelAttentionLevel = hasUnreadThreads
    ? attention.level
    : InboxAttentionLevel.NONE;
  const hasChannelAttention =
    channelAttentionLevel !== InboxAttentionLevel.NONE;
  const openChannelInbox = () =>
    void navigateToDefaultInboxView({ channelId: channel.id });

  return (
    <>
      {isChannelAccessible && (
        <NavigationMenuTabFirstItemOpenEffect onOpen={openChannelInbox} />
      )}
      <NavigationDrawerItem
        label={channel.name}
        secondaryLabel={isChannelAccessible ? undefined : t`Not open to you`}
        Icon={icon ?? <AiChatChannelIcon channel={channel} />}
        iconAccessory={
          hasChannelAttention && !isNavigationDrawerContentExpanded ? (
            <StyledNavigationDrawerAttentionDot
              data-attention-level={channelAttentionLevel}
              aria-hidden="true"
            />
          ) : undefined
        }
        accessibleSecondaryLabel={
          hasChannelAttention
            ? t(INBOX_ATTENTION_LEVEL_LABELS[channelAttentionLevel])
            : undefined
        }
        variant={isChannelAccessible ? 'default' : 'tertiary'}
        isUnread={hasUnreadThreads}
        active={isActive}
        onClick={isChannelAccessible ? openChannelInbox : undefined}
        triggerEvent="CLICK"
        trailingIcon={
          hasChannelAttention ? (
            <StyledNavigationDrawerAttentionDot
              data-attention-level={channelAttentionLevel}
              data-placement="inline"
              aria-hidden="true"
            />
          ) : undefined
        }
        rightOptions={rightOptions}
        isRightOptionsDropdownOpen={isRightOptionsDropdownOpen}
      />
    </>
  );
};
