import { isDefined } from 'twenty-shared/utils';

import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { isHomeNavigationMenuTab } from '@/navigation-menu-item/common/utils/isHomeNavigationMenuTab';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const useIsHomeNavigationMenuTabHidden = () => {
  const navigationMenuItems = useAtomStateValue(navigationMenuItemsSelector);
  const { homeNavigationMenuTab } = useHomeNavigationMenuTab();

  return (
    !isDefined(homeNavigationMenuTab) &&
    navigationMenuItems.some(isHomeNavigationMenuTab)
  );
};
