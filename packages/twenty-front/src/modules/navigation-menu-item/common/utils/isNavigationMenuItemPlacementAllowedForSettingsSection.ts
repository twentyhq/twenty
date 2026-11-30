import { isSettingsNativePageNavigationMenuItem } from '@/navigation-menu-item/common/utils/isSettingsNativePageNavigationMenuItem';
import { isSettingsNavigationMenuSection } from '@/navigation-menu-item/common/utils/isSettingsNavigationMenuSection';
import { type NavigationMenuItem } from '~/generated-metadata/graphql';

export const isNavigationMenuItemPlacementAllowedForSettingsSection = ({
  item,
  destinationParentId,
  items,
}: {
  item: Pick<NavigationMenuItem, 'type' | 'nativePageKey'>;
  destinationParentId: string | null;
  items: Pick<NavigationMenuItem, 'id' | 'builtInSectionKey'>[];
}) =>
  isSettingsNativePageNavigationMenuItem(item) ===
  isSettingsNavigationMenuSection(
    items.find(({ id }) => id === destinationParentId),
  );
