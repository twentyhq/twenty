import { LazyNavigationMenuItemDndKitProvider } from '@/navigation-menu-item/display/dnd/providers/LazyNavigationMenuItemDndKitProvider';
import { LazyWorkspaceSectionListDndKit } from '@/navigation-menu-item/display/sections/workspace/components/LazyWorkspaceSectionListDndKit';

export const preloadNavigationMenuItemDndKit = (): void => {
  LazyNavigationMenuItemDndKitProvider.preload();
  LazyWorkspaceSectionListDndKit.preload();
};
