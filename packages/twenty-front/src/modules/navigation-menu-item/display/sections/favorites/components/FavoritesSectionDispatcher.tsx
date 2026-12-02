import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { NavigationSections } from '@/navigation-menu-item/common/constants/NavigationSections';
import { NavigationMenuItemDndKitProvider } from '@/navigation-menu-item/display/dnd/providers/NavigationMenuItemDndKitProvider';
import { useSortedNavigationMenuItems } from '@/navigation-menu-item/display/hooks/useSortedNavigationMenuItems';
import { FavoritesSection } from '@/navigation-menu-item/display/sections/favorites/components/FavoritesSection';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type FavoritesSectionDispatcherProps = {
  isVisibleInLayoutCustomizationMode?: boolean;
};

export const FavoritesSectionDispatcher = ({
  isVisibleInLayoutCustomizationMode = false,
}: FavoritesSectionDispatcherProps) => {
  const isLayoutCustomizationModeEnabled = useAtomStateValue(
    isLayoutCustomizationModeEnabledState,
  );
  const { navigationMenuItemsSorted } = useSortedNavigationMenuItems();

  const hasFavorites = navigationMenuItemsSorted.some((item) => !item.parentId);

  const isHiddenByLayoutCustomizationMode =
    isLayoutCustomizationModeEnabled && !isVisibleInLayoutCustomizationMode;

  if (!hasFavorites || isHiddenByLayoutCustomizationMode) {
    return null;
  }

  return (
    <NavigationMenuItemDndKitProvider section={NavigationSections.FAVORITES}>
      <FavoritesSection />
    </NavigationMenuItemDndKitProvider>
  );
};
