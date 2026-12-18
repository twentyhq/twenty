import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconInbox } from 'twenty-ui/icon';

import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { activeInboxViewScopeComponentSelector } from '@/inbox/states/selectors/activeInboxViewScopeComponentSelector';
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
  const activeInboxViewScope = useAtomComponentSelectorValue(
    activeInboxViewScopeComponentSelector,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();
  const openPersonalInbox = () => void navigateToDefaultInboxView();
  const hasUnreadThreads = personalInboxAttention.count > 0;

  const isPersonalInboxActive =
    isDefined(activeInboxViewScope) &&
    !isDefined(activeInboxViewScope.channelId);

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
