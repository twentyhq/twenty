import { useLingui } from '@lingui/react/macro';
import { IconPlus } from 'twenty-ui/icon';

import { navigationMenuItemIdToRenameState } from '@/navigation-menu-item/common/states/navigationMenuItemIdToRenameState';
import { MainNavigationDrawerTab } from '@/navigation/components/MainNavigationDrawerTab';
import { useCreateNavigationMenuTab } from '@/navigation/hooks/useCreateNavigationMenuTab';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';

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
  const setNavigationMenuItemIdToRename = useSetAtomState(
    navigationMenuItemIdToRenameState,
  );

  const handleClick = () => {
    setNavigationMenuItemIdToRename(createNavigationMenuTab());
  };

  return (
    <MainNavigationDrawerTab
      Icon={IconPlus}
      label={t`Add tab`}
      isActive={false}
      isExpanded={isExpanded}
      isDisabled={false}
      tooltip={t`Add tab`}
      shouldShowTooltip={shouldShowTooltip}
      isLabelHidden={isLabelHidden}
      onClick={handleClick}
    />
  );
};
