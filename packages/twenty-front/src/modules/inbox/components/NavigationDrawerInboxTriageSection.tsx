import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconInbox } from 'twenty-ui/icon';

import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { useInboxAttention } from '@/inbox/hooks/useInboxAttention';
import { useOpenInboxView } from '@/inbox/hooks/useOpenInboxView';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { activeInboxViewComponentSelector } from '@/inbox/states/selectors/activeInboxViewComponentSelector';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';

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
  const activeInboxView = useAtomComponentSelectorValue(
    activeInboxViewComponentSelector,
    MAIN_CONTEXT_STORE_INSTANCE_ID,
  );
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
        trailingIcon={
          hasAttention ? (
            <NavigationDrawerInboxCountBadge
              count={triage.count}
              attentionLevel={triage.level}
            />
          ) : undefined
        }
        rightOptions={headerAction}
        alwaysShowRightOptions={isDefined(headerAction)}
      />
    </>
  );
};
