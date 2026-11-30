import { useLingui } from '@lingui/react/macro';
import { type ReactElement, type ReactNode, useId, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Collapsible } from 'twenty-ui/primitives/layout';

import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { AiChatChannelIcon } from '@/ai-chat/threads/components/AiChatChannelIcon';
import { INBOX_CHANNEL_NAVIGATION_ITEMS } from '@/inbox/constants/InboxChannelNavigationItems';
import { useOpenInboxChannel } from '@/inbox/hooks/useOpenInboxChannel';
import { type InboxChannelSummary } from '@/inbox/types/InboxChannelSummary';
import { type InboxChannelView } from '@/inbox/types/InboxChannelView';
import { getInboxChannelNavigationItemOrThrow } from '@/inbox/utils/getInboxChannelNavigationItemOrThrow';
import { getInboxChannelViewKey } from '@/inbox/utils/getInboxChannelViewKey';
import { type AiChatChannel } from '@/ai-chat/threads/types/AiChatChannel';
import { NavigationMenuItemFolderChevron } from '@/navigation-menu-item/display/folder/components/NavigationMenuItemFolderChevron';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { NavigationDrawerItemGroup } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItemGroup';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { getNavigationSubItemLeftAdornment } from '@/ui/navigation/navigation-drawer/utils/getNavigationSubItemLeftAdornment';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';

type NavigationDrawerInboxChannelNavigationProps = {
  channel: AiChatChannel;
  summary?: InboxChannelSummary;
  channelView: InboxChannelView | null;
  isActive: boolean;
  icon?: ReactElement;
  rightOptions?: ReactNode;
  isRightOptionsDropdownOpen?: boolean;
};

export const NavigationDrawerInboxChannelNavigation = ({
  channel,
  summary,
  channelView,
  isActive,
  icon,
  rightOptions,
  isRightOptionsDropdownOpen,
}: NavigationDrawerInboxChannelNavigationProps) => {
  const { t } = useLingui();
  const childrenId = useId();
  const { openInboxChannel } = useOpenInboxChannel();
  const isNavigationDrawerContentExpanded =
    useIsNavigationDrawerContentExpanded();
  const channelViewKey = isDefined(channelView)
    ? getInboxChannelViewKey(channelView)
    : null;
  const [collapsedChannelViewKey, setCollapsedChannelViewKey] = useState<
    string | null
  >(null);

  if (
    isDefined(collapsedChannelViewKey) &&
    collapsedChannelViewKey !== channelViewKey
  ) {
    setCollapsedChannelViewKey(null);
  }

  const isChannelAccessible = channel.isAccessible ?? false;
  const canShowChildren =
    isChannelAccessible && isNavigationDrawerContentExpanded;
  const areChildrenVisible =
    canShowChildren && isActive && collapsedChannelViewKey !== channelViewKey;
  const selectedItem =
    isActive && isDefined(channelView)
      ? getInboxChannelNavigationItemOrThrow(channelView)
      : undefined;
  const selectedIndex = INBOX_CHANNEL_NAVIGATION_ITEMS.findIndex(
    (item) => item === selectedItem,
  );

  const handleClick = () => {
    if (!isActive) {
      setCollapsedChannelViewKey(null);
      openInboxChannel({ channelId: channel.id });

      return;
    }

    if (!canShowChildren && isDefined(channelView)) {
      openInboxChannel(channelView);

      return;
    }

    setCollapsedChannelViewKey(areChildrenVisible ? channelViewKey : null);
  };

  return (
    <NavigationDrawerItemGroup>
      {isChannelAccessible && (
        <NavigationMenuTabFirstItemOpenEffect onOpen={handleClick} />
      )}
      <NavigationDrawerItem
        label={channel.name}
        secondaryLabel={isChannelAccessible ? undefined : t`Not open to you`}
        Icon={icon ?? <AiChatChannelIcon channel={channel} />}
        variant={isChannelAccessible ? 'default' : 'tertiary'}
        isUnread={summary?.hasUnreadOpen}
        active={isActive && !areChildrenVisible}
        onClick={isChannelAccessible ? handleClick : undefined}
        triggerEvent="CLICK"
        preventCollapseOnMobile={canShowChildren}
        aria-expanded={canShowChildren ? areChildrenVisible : undefined}
        aria-controls={areChildrenVisible ? childrenId : undefined}
        trailingIcon={
          isChannelAccessible ? (
            <NavigationMenuItemFolderChevron isOpen={areChildrenVisible} />
          ) : undefined
        }
        rightOptions={rightOptions}
        isRightOptionsDropdownOpen={isRightOptionsDropdownOpen}
      />
      <Collapsible.Root open={areChildrenVisible}>
        <Collapsible.Panel id={childrenId} dimension="height">
          {INBOX_CHANNEL_NAVIGATION_ITEMS.map(
            (
              { channelStatus, label, Icon, countKey, unreadKey, needsYouKey },
              index,
            ) => {
              const count = isDefined(countKey)
                ? summary?.[countKey]
                : undefined;
              const hasCount = isDefined(count) && count > 0;

              return (
                <NavigationDrawerItem
                  key={channelStatus}
                  label={t(label)}
                  accessibleSecondaryLabel={hasCount ? `${count}` : undefined}
                  Icon={Icon}
                  isUnread={isDefined(unreadKey) ? summary?.[unreadKey] : false}
                  active={index === selectedIndex}
                  indentationLevel={2}
                  subItemIndentation="compact"
                  subItemState={getNavigationSubItemLeftAdornment({
                    index,
                    arrayLength: INBOX_CHANNEL_NAVIGATION_ITEMS.length,
                    selectedIndex,
                  })}
                  onClick={() =>
                    openInboxChannel({
                      channelId: channel.id,
                      channelStatus,
                    })
                  }
                  triggerEvent="CLICK"
                  rightOptions={
                    hasCount ? (
                      <NavigationDrawerInboxCountBadge
                        count={count}
                        isNeedingYou={
                          isDefined(needsYouKey) && summary?.[needsYouKey]
                        }
                      />
                    ) : undefined
                  }
                  alwaysShowRightOptions={hasCount}
                />
              );
            },
          )}
        </Collapsible.Panel>
      </Collapsible.Root>
    </NavigationDrawerItemGroup>
  );
};
