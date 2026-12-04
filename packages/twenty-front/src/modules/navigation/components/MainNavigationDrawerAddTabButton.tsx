import { useLingui } from '@lingui/react/macro';
import { IconPlus } from 'twenty-ui/icon';

import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { useCreateNavigationMenuTab } from '@/navigation/hooks/useCreateNavigationMenuTab';

type MainNavigationDrawerAddTabButtonProps = {
  isExpanded: boolean;
  shouldShowTooltip: boolean;
  isLabelHidden: boolean;
};

export const MainNavigationDrawerAddTabButton = ({
  isExpanded,
  shouldShowTooltip,
  isLabelHidden,
}: MainNavigationDrawerAddTabButtonProps) => {
  const { t } = useLingui();
  const { createNavigationMenuTab } = useCreateNavigationMenuTab();

  return (
    <MainNavigationDrawerTab
      data-navigation-drawer-tab-key="add-tab"
      Icon={IconPlus}
      label={t`Add tab`}
      isActive={false}
      isExpanded={isExpanded}
      isDisabled={false}
      tooltip={t`Add tab`}
      shouldShowTooltip={shouldShowTooltip}
      isLabelHidden={isLabelHidden}
      onClick={createNavigationMenuTab}
    />
  );
};
