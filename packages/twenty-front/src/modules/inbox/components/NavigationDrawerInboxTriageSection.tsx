import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconInbox } from 'twenty-ui/icon';

import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useOpenInboxView } from '@/inbox/hooks/useOpenInboxView';
import { activeInboxViewSelector } from '@/inbox/states/selectors/activeInboxViewSelector';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type NavigationDrawerInboxTriageSectionProps = {
  label?: string;
  headerAction?: ReactNode;
};

export const NavigationDrawerInboxTriageSection = ({
  label,
  headerAction,
}: NavigationDrawerInboxTriageSectionProps) => {
  const { t } = useLingui();
  const { triage } = useInboxAttention();
  const activeInboxView = useAtomStateValue(activeInboxViewSelector);
  const { openInboxView } = useOpenInboxView();
  const openInbox = () => void openInboxView();
  const hasAttention = triage.count > 0;

  return (
    <>
      <NavigationMenuTabFirstItemOpenEffect onOpen={openInbox} />
      <NavigationDrawerItem
        label={label ?? t`Inbox`}
        Icon={IconInbox}
        isUnread={hasAttention}
        active={
          isDefined(activeInboxView) && !isDefined(activeInboxView.channelId)
        }
        onClick={openInbox}
        triggerEvent="CLICK"
        rightOptions={
          headerAction ??
          (hasAttention ? (
            <NavigationDrawerInboxCountBadge
              count={triage.count}
              attentionLevel={triage.level}
            />
          ) : undefined)
        }
        alwaysShowRightOptions={isDefined(headerAction) || hasAttention}
      />
    </>
  );
};
