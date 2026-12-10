import { isDefined } from 'twenty-shared/utils';

import { useActiveNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useActiveNavigationMenuTab';
import { useIsHomeNavigationMenuTabHidden } from '@/navigation-menu-item/display/hooks/useIsHomeNavigationMenuTabHidden';

export const useIsEveryNavigationMenuTabHidden = () => {
  const isHomeNavigationMenuTabHidden = useIsHomeNavigationMenuTabHidden();
  const activeNavigationMenuTab = useActiveNavigationMenuTab();

  return isHomeNavigationMenuTabHidden && !isDefined(activeNavigationMenuTab);
};
