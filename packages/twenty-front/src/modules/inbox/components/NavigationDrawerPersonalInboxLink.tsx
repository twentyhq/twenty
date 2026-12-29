import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconInbox } from 'twenty-ui/icon';

import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { INBOX_LABEL } from '@/inbox/constants/InboxLabel';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useNavigateToDefaultInboxView } from '@/inbox/hooks/useNavigateToDefaultInboxView';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { activeInboxViewSelector } from '@/inbox/states/selectors/activeInboxViewSelector';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { NavigationDrawerSection } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerSection';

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
  const activeInboxView = useAtomStateValue(activeInboxViewSelector);
  const { navigateToDefaultInboxView } = useNavigateToDefaultInboxView();
  const openPersonalInbox = () => void navigateToDefaultInboxView();
  const hasUnreadThreads = personalInboxAttention.count > 0;

  const isPersonalInboxActive =
    isDefined(activeInboxView) && !isDefined(activeInboxView.channelId);

  return (
    <NavigationDrawerSection>
      <NavigationMenuTabFirstItemOpenEffect onOpen={openPersonalInbox} />
      <NavigationDrawerItem
        label={label ?? t(INBOX_LABEL)}
        Icon={IconInbox}
        isUnread={hasUnreadThreads}
        active={isPersonalInboxActive}
        onClick={openPersonalInbox}
        triggerEvent="CLICK"
        rightOptions={
          hasUnreadThreads ? (
            <>
              <NavigationDrawerInboxCountBadge
                count={personalInboxAttention.count}
                attentionLevel={personalInboxAttention.level}
              />
              {headerAction}
            </>
          ) : (
            headerAction
          )
        }
        alwaysShowRightOptions
      />
    </NavigationDrawerSection>
  );
};
