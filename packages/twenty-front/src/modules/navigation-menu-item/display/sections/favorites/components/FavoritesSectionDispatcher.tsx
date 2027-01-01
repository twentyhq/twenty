import { isNavigationCustomizationEnabledSelector } from '@/layout-customization/states/isNavigationCustomizationEnabledSelector';
import { NavigationSections } from '@/navigation-menu-item/common/constants/NavigationSections';
import { NavigationMenuItemDndKitProvider } from '@/navigation-menu-item/display/dnd/providers/NavigationMenuItemDndKitProvider';
import { FavoritesSection } from '@/navigation-menu-item/display/sections/favorites/components/FavoritesSection';
import { useHasFavorites } from '@/navigation-menu-item/display/sections/favorites/hooks/useHasFavorites';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

export const FavoritesSectionDispatcher = () => {
  const isNavigationCustomizationEnabled = useAtomStateValue(
    isNavigationCustomizationEnabledSelector,
  );
  const hasFavorites = useHasFavorites();

  if (!hasFavorites || isNavigationCustomizationEnabled) {
    return null;
  }

  return (
    <NavigationMenuItemDndKitProvider section={NavigationSections.FAVORITES}>
      <FavoritesSection />
    </NavigationMenuItemDndKitProvider>
  );
};
