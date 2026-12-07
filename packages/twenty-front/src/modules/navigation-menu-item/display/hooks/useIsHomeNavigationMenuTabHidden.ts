import { isDefined } from 'twenty-shared/utils';

import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { isHomeNavigationMenuTab } from '@/navigation-menu-item/common/utils/isHomeNavigationMenuTab';
import { useHomeNavigationMenuTab } from '@/navigation-menu-item/display/hooks/useHomeNavigationMenuTab';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const useIsHomeNavigationMenuTabHidden = () => {
  const navigationMenuItems = useAtomStateValue(navigationMenuItemsSelector);
  const { homeNavigationMenuTab } = useHomeNavigationMenuTab();
  const isCustomizableSidebarEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_CUSTOMIZABLE_SIDEBAR_ENABLED,
  );

  return (
    isCustomizableSidebarEnabled &&
    !isDefined(homeNavigationMenuTab) &&
    navigationMenuItems.some(isHomeNavigationMenuTab)
  );
};
