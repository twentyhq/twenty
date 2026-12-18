import { useLingui } from '@lingui/react/macro';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import {
  INBOX_THREAD_PRESET_FILTER,
  type InboxThreadPresetFilter,
} from 'twenty-shared/ai';

import { NavigationDrawerInboxCountBadge } from '@/inbox/components/NavigationDrawerInboxCountBadge';
import { INBOX_THREAD_PRESET_FILTER_ICONS } from '@/inbox/constants/InboxThreadPresetFilterIcons';
import { INBOX_THREAD_PRESET_FILTER_LABELS } from '@/inbox/constants/InboxThreadPresetFilterLabels';
import { INBOX_INSTANCE_ID } from '@/inbox/constants/InboxInstanceId';
import { type InboxAttentionCount } from '@/inbox/types/InboxAttentionCount';
import { useOpenInboxPresetFilter } from '@/inbox/hooks/useOpenInboxPresetFilter';
import { inboxSelectedThreadListSourceState } from '@/inbox/states/inboxSelectedThreadListSourceState';
import { isInboxOpenThreadPresetFilter } from '@/inbox/utils/isInboxOpenThreadPresetFilter';
import { StyledNavigationDrawerAttentionDot } from '@/navigation/components/StyledNavigationDrawerAttentionDot';
import { NavigationDrawerItem } from '@/ui/navigation/navigation-drawer/components/NavigationDrawerItem';
import { useIsNavigationDrawerContentExpanded } from '@/ui/navigation/navigation-drawer/hooks/useIsNavigationDrawerContentExpanded';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isInboxPath } from '~/utils/isInboxPath';
import { NavigationMenuTabFirstItemOpenEffect } from '@/navigation-menu-item/display/effect-components/NavigationMenuTabFirstItemOpenEffect';

type NavigationDrawerInboxTriageItemProps = {
  presetFilter: InboxThreadPresetFilter;
  attention?: InboxAttentionCount;
};

export const NavigationDrawerInboxTriageItem = ({
  presetFilter,
  attention,
}: NavigationDrawerInboxTriageItemProps) => {
  const { t } = useLingui();
  const location = useLocation();
  const isNavigationDrawerContentExpanded =
    useIsNavigationDrawerContentExpanded();
  const inboxSelectedThreadListSource = useAtomStateValue(
    inboxSelectedThreadListSourceState,
  );
  const { openInboxPresetFilter } = useOpenInboxPresetFilter(INBOX_INSTANCE_ID);
  const isCurrentFilter =
    inboxSelectedThreadListSource.type === 'presetFilter' &&
    (inboxSelectedThreadListSource.presetFilter === presetFilter ||
      (presetFilter === INBOX_THREAD_PRESET_FILTER.OPEN &&
        isInboxOpenThreadPresetFilter(
          inboxSelectedThreadListSource.presetFilter,
        )));
  const hasAttention = isDefined(attention) && attention.count > 0;

  return (
    <>
      <NavigationMenuTabFirstItemOpenEffect
        onOpen={() => openInboxPresetFilter(presetFilter)}
      />
      <NavigationDrawerItem
        label={t(INBOX_THREAD_PRESET_FILTER_LABELS[presetFilter])}
        isUnread={hasAttention}
        Icon={INBOX_THREAD_PRESET_FILTER_ICONS[presetFilter]}
        iconAccessory={
          hasAttention && !isNavigationDrawerContentExpanded ? (
            <StyledNavigationDrawerAttentionDot
              data-attention-level={attention.level}
              aria-hidden="true"
            />
          ) : undefined
        }
        active={isInboxPath(location.pathname) && isCurrentFilter}
        onClick={() => openInboxPresetFilter(presetFilter)}
        triggerEvent="CLICK"
        rightOptions={
          hasAttention ? (
            <NavigationDrawerInboxCountBadge
              count={attention.count}
              attentionLevel={attention.level}
            />
          ) : undefined
        }
        alwaysShowRightOptions={hasAttention}
      />
    </>
  );
};
