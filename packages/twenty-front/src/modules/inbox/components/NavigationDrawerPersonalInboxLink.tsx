import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconInbox } from 'twenty-ui/icon';

import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { inboxListPaneViewScopeSelector } from '@/inbox/states/selectors/inboxListPaneViewScopeSelector';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';

type NavigationDrawerPersonalInboxLinkProps = {
  label?: string;
  headerAction?: ReactNode;
};

export const NavigationDrawerPersonalInboxLink = ({
  label,
  headerAction,
}: NavigationDrawerPersonalInboxLinkProps) => {
  const { t } = useLingui();
  const { triage: personalInboxAttention } = useInboxAttention();
  const inboxListPaneViewScope = useAtomStateValue(
    inboxListPaneViewScopeSelector,
  );
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();
  const openPersonalInbox = () => void navigateToDefaultInboxView();
  const hasUnreadThreads = personalInboxAttention.count > 0;

  const isPersonalInboxActive =
    isDefined(inboxListPaneViewScope) &&
    !isDefined(inboxListPaneViewScope.channelId);

  return (
    <>
      <NavigationMenuTabFirstItemOpenEffect onOpen={openPersonalInbox} />
      <NavigationDrawerItem
        label={label ?? t`Inbox`}
        Icon={IconInbox}
        isUnread={hasUnreadThreads}
        active={isPersonalInboxActive}
        onClick={openPersonalInbox}
        triggerEvent="CLICK"
        trailingIcon={
          hasUnreadThreads ? (
            <NavigationDrawerInboxCountBadge
              count={personalInboxAttention.count}
              attentionLevel={personalInboxAttention.level}
            />
          ) : undefined
        }
        rightOptions={headerAction}
        alwaysShowRightOptions={isDefined(headerAction)}
      />
    </>
  );
};
